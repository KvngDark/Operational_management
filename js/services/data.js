/** Consultas, transformação de dados, relatórios e operações de registros. */
import { SIZE, SUMMARY_TTL, TEST_PREFIX } from '../config.js?v=7.0.3';
import { markTiming } from '../core/navigation.js?v=7.0.3';
import { canChangeRecordStatus, canExecuteRecord, canReturnPending, canScheduleRecord, name } from '../core/permissions.js?v=7.0.3';
import { state } from '../core/state.js?v=7.0.3';
import { getRows, pageRows, rpc } from './api.js?v=7.0.3';
import { ensureToken } from './auth.js?v=7.0.3';
import { addSearch, clientSelect, dayEnd, dayStart, eventParams, recordParams } from './queries.js?v=7.0.3';
import { date, kinds, statuses, scheduledDate, localSchedule } from '../utils/formatters.js?v=7.0.3';

export function mapClient(c) {
    return { ...c, supervisors: (c.assignments || []).map(a => a.supervisor_id), supervisor: c.assignments?.[0]?.supervisor_id };
}

export function mapRecord(r) {
    if (r.client)
        state.clientMap.set(r.client_id, { ...state.clientMap.get(r.client_id), ...r.client });
    return { id: r.id, client: r.client_id, supervisor: r.supervisor_id, author: r.created_by, kind: r.kind, status: r.status, created: r.created_at, scheduled: r.scheduled_at ?? null, description: r.description, events: [] };
}

export function mapEvent(e) {
    return { id: e.id, type: e.event_type, author: e.actor_id, actorName: e.actor_name, actorRole: e.actor_role, at: e.created_at, body: e.body, visitReport: e.is_visit_report === true, old: e.old_status, next: e.new_status };
}

export function paged(raw, key, mapper) {
    state.more[key] = raw.length > SIZE;
    return raw.slice(0, SIZE).map(mapper);
}

export function setClients(raw) {
    state.data.clients = paged(raw, 'clients', mapClient);
    state.data.clients.forEach(c => state.clientMap.set(c.id, c));
}

export async function getSummary(filtered = false) {
    if (!filtered && state.summaryCache && Date.now() - state.summaryCache.at < SUMMARY_TTL)
        return state.summaryCache.value;
    let result = await rpc('go3_summary', { p_kind: filtered ? state.type || null : null, p_status: filtered ? state.status || null : null, p_supervisor: filtered ? state.supervisor || null : null, p_actor: filtered ? state.actor || null : null, p_from: filtered ? dayStart(state.from) : null, p_until: filtered ? dayEnd(state.to) : null });
    if (!filtered)
        state.summaryCache = { at: Date.now(), value: result };
    return result;
}

export async function readRecord(id) {
    let rs = await getRows('records', { ...recordParams({ filters: false, full: true }), id: 'eq.' + id, limit: 1 });
    if (!rs[0])
        throw Error('Registro indisponível ou sem permissão.');
    return mapRecord(rs[0]);
}

/** Relatos de visitas anteriores: o banco valida o chamado atribuído e limita a consulta. */
export async function loadVisitReports(record) {
    if (record.kind !== 'atendimento' || record.supervisor !== state.user || !canExecuteRecord(record)) return [];
    const rows = await rpc('go634_visit_reports', { p_record: record.id });
    if (!Array.isArray(rows)) throw Error('Resposta inesperada dos relatos anteriores.');
    return rows;
}

export async function readClient(id) {
    let cs = await getRows('clients', { select: clientSelect, id: 'eq.' + id, limit: 1 });
    if (!cs[0])
        throw Error('Cliente indisponível ou sem permissão.');
    let c = mapClient(cs[0]);
    state.clientMap.set(c.id, c);
    return c;
}

export async function loadProfiles() {
    let result = [];
    for (let off = 0; ; off += 500) {
        let p = await getRows('profiles', { select: 'id,name,role,active', order: 'id', limit: 500, offset: off });
        result.push(...p);
        if (p.length < 500)
            break;
    }
    state.data.people = result;
    let profile = result.find(p => p.id === state.session.user.id && p.active);
    if (!profile)
        throw Error('Conta sem perfil ativo. Execute o SQL de perfis.');
    state.user = profile.id;
}

export async function lookupClients(q = '', selected = '') {
    await ensureToken();
    let params = addSearch({ select: 'id,name,phone', name: 'like.' + TEST_PREFIX + '*', order: 'name.asc,id.asc', limit: SIZE }, q);
    let rows = await getRows('clients', params);
    if (selected && !rows.some(c => c.id === selected)) {
        let c = await readClient(selected);
        if (c.name.startsWith(TEST_PREFIX))
            rows = [{ ...c, assignments: c.supervisors.map(supervisor_id => ({ supervisor_id })) }, ...rows.slice(0, SIZE - 1)];
    }
    state.modal.choices = rows.map(mapClient);
    state.modal.selected = state.modal.choices.some(c => c.id === selected) ? selected : '';
    state.modal.search = q;
}

export async function saveEvent(id, action, body = '', newStatus = null) {
    const r = state.data.records.find(r => r.id === id);
    if (!canExecuteRecord(r)) throw Error('Sem permissão para alterar este registro.');
    if (!['observacao', 'status', 'baixa'].includes(action)) throw Error('Ação inválida.');
    if (action !== 'observacao' && !canChangeRecordStatus(r)) throw Error('Transição inválida.');
    if (action === 'status' && (newStatus !== (r.status === 'pendente' ? 'em_andamento' : 'pendente') || canReturnPending(r))) throw Error('Transição inválida. Use o formulário de pendência quando necessário.');
    body = String(body ?? '').trim();
    const optionalReport = action === 'baixa' && r.kind === 'atendimento';
    if (optionalReport && body.length > 12000) throw Error('Relato de até 12000 caracteres.');
    if (action !== 'status' && !optionalReport && (!body || body.length > 12000)) throw Error('Informe o texto obrigatório (até 12000 caracteres).');
    if (!state.clientMap.get(r?.client)?.name.startsWith(TEST_PREFIX))
        throw Error('Altere somente registros de clientes de teste.');
    await rpc('add_record_event', { p_record: id, p_action: action, p_body: body, p_status: newStatus });
    state.summaryCache = null;
    state.offsets.events = 0;
    await refreshRecordEvents(id);
}

/** Registra a pendência por uma RPC restrita, sem abrir a RPC genérica ao supervisor. */
export async function returnPending(id, reason) {
    const record = state.data.records.find(r => r.id === id);
    if (!canReturnPending(record))
        throw Error('Sem permissão para retornar este atendimento à pendência.');
    const body = String(reason ?? '').trim();
    if (!body || body.length > 2000)
        throw Error('Informe o motivo da pendência (até 2000 caracteres).');
    if (!state.clientMap.get(record.client)?.name.startsWith(TEST_PREFIX))
        throw Error('Altere somente registros de clientes de teste.');
    await rpc('go51_return_pending', { p_record: id, p_reason: body });
    state.summaryCache = null;
    state.offsets.events = 0;
    await refreshRecordEvents(id);
}

export async function rescheduleRecord(id, day, time) {
    const r = state.data.records.find(r => r.id === id);
    if (!canScheduleRecord(r)) throw Error('Sem permissão para reagendar este atendimento.');
    if (!state.clientMap.get(r.client)?.name.startsWith(TEST_PREFIX)) throw Error('Altere somente registros de clientes de teste.');
    await rpc('go703_reschedule', { p_record: id, p_scheduled_local: localSchedule(day, time) });
    state.offsets.events = 0;
    await refreshRecordEvents(id);
}

async function refreshRecordEvents(id) {
    let t = performance.now(), n = state.calls;
    let [fresh, raw] = await Promise.all([readRecord(id), pageRows('record_events', eventParams(id), state.offsets.events)]);
    fresh.events = paged(raw, 'events', mapEvent);
    const previous = state.data.records.find(r => r.id === id);
    fresh.previousReports = previous?.previousReports || [];
    fresh.previousReportsError = previous?.previousReportsError || '';
    state.data.records = [fresh];
    markTiming(t, n);
}

export async function exportCsv() {
    await ensureToken();
    const p = recordParams();
    let all = [['Cliente', 'Tipo', 'Cidade', 'Bairro', 'Supervisor', 'Status', 'Agendado para (horário de Brasília)', 'Criado em']], off = 0;
    for (; ;) {
        let rows = await getRows('records', { ...p, limit: 500, offset: off });
        for (let r of rows)
            all.push([r.client?.name, kinds[r.kind], r.client?.city, r.client?.district, name(r.supervisor_id), statuses[r.status], r.kind === 'atendimento' ? scheduledDate(r.scheduled_at) : '—', date(r.created_at)]);
        off += rows.length;
        if (rows.length < 500)
            break;
    }
    let csv = '\ufeff' + all.map(row => row.map(v => '"' + String(v ?? '').replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""') + '"').join(';')).join('\n');
    let url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a');
    a.href = url;
    a.download = 'relatorio-teste.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}
