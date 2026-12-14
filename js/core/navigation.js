import { loadAccess } from './access.js?v=6.4.0';
/** Navegação, carregamento de telas e atualização paginada. */
import { SIZE } from '../config.js?v=6.4.0';
import { allowedPage, isOps, isManagement } from './permissions.js?v=6.4.0';
import { state } from './state.js?v=6.4.0';
import { hidePrivate, readPrivate, setPrivate } from '../services/addresses.js?v=6.4.0';
import { getRows, pageRows } from '../services/api.js?v=6.4.0';
import { ensureToken } from '../services/auth.js?v=6.4.0';
import { getSummary, loadProfiles, loadVisitReports, mapEvent, mapRecord, paged, readClient, readRecord, setClients } from '../services/data.js?v=6.4.0';
import { addSearch, clientSelect, eventParams, eventSelect, recordParams } from '../services/queries.js?v=6.4.0';
import { loadAdminView, resetAdmin } from '../admin/service.js?v=6.4.0';
import { render } from '../views/layout.js?v=6.4.0';

export function markTiming(t, n) {
    state.bench = 'Última consulta da tela: ' + Math.round(performance.now() - t) + ' ms · ' + (state.calls - n) + ' requisição(ões) HTTP · páginas de até ' + SIZE + ' itens.';
}

export async function loadView() {
    hidePrivate();
    await ensureToken();
    let t = performance.now(), n = state.calls;
    state.clientMap.clear();
    state.data.clients = [];
    state.data.records = [];
    state.events = [];
    state.more = {};
    if (!isManagement()) await loadAccess();
    if (isManagement()) {
        if (!state.admin) resetAdmin();
        await loadAdminView();
        markTiming(t, n);
        return;
    }
    if (state.page === 'dashboard' && !isOps()) {
        let [s, a] = await Promise.all([getSummary(), getRows('records', { ...recordParams({ kind: 'atendimento', filters: false }), limit: 4 })]);
        state.summary = s;
        state.data.records = a.map(mapRecord);
    }
    else if (state.page === 'dashboard') {
        let [s, a, o, e] = await Promise.all([getSummary(), getRows('records', { ...recordParams({ kind: 'atendimento', filters: false }), limit: 4 }), getRows('records', { ...recordParams({ kind: 'ocorrencia', filters: false }), limit: 4 }), getRows('record_events', { select: eventSelect, order: 'created_at.desc,id.desc', limit: 4 })]);
        state.summary = s;
        state.data.records = [...a, ...o].map(mapRecord);
        state.events = e.map(mapEvent);
    }
    else if (['clientes','cliente-ficha'].includes(state.page) && state.detail) {
        let id = state.detail, user = state.user;
        const params = recordParams({ client: id, kind: isOps() ? '' : 'atendimento', filters: false });
        if (!isOps()) params.supervisor_id = 'eq.' + user;
        let [c, r, a] = await Promise.all([readClient(id), pageRows('records', params, state.offsets.records), readPrivate(id).then(value => ({ value }), err => ({ error: err.message }))]);
        if (state.user !== user || state.detail !== id) return;
        state.data.clients = [c];
        state.data.records = paged(r, 'records', mapRecord);
        if (a.error)
            state.addressError = a.error;
        else
            setPrivate(id, a.value);
    }
    else if (state.page === 'clientes') {
        setClients(await pageRows('clients', addSearch({ select: clientSelect, order: 'name.asc,id.asc' }, state.query), state.offsets.clients));
    }
    else if (state.page === 'relatorios') {
        let [s, r, e] = await Promise.all([getSummary(true), pageRows('records', recordParams(), state.offsets.records), pageRows('record_events', eventParams(), state.offsets.events)]);
        state.summary = s;
        state.data.records = paged(r, 'records', mapRecord);
        state.events = paged(e, 'events', mapEvent);
    }
    else if (state.page === 'usuarios') {
        await loadProfiles();
    }
    else if (state.detail) {
        let [r, e] = await Promise.all([readRecord(state.detail), pageRows('record_events', eventParams(state.detail), state.offsets.events)]);
        r.events = paged(e, 'events', mapEvent);
        state.data.records = [r];
        if (!isOps()) {
            const user = state.user, detail = state.detail;
            const [address, reports] = await Promise.allSettled([readPrivate(r.client), loadVisitReports(r)]);
            if (state.user !== user || state.detail !== detail) return;
            if (address.status === 'fulfilled') setPrivate(r.client, address.value);
            else state.addressError = address.reason.message;
            if (reports.status === 'fulfilled') r.previousReports = reports.value;
            else r.previousReportsError = 'Não foi possível consultar os relatos anteriores. Atualize a tela e tente novamente.';
        }
    }
    else {
        state.data.records = paged(await pageRows('records', recordParams({ kind: state.page }), state.offsets.records), 'records', mapRecord);
    }
    markTiming(t, n);
}

export async function go(p, d = '', preset = '', restore = null) {
    if (!allowedPage(p) || (p === 'cliente-ficha' && !d))
        throw Error('Sem permissão.');
    hidePrivate();
    if (isManagement()) { resetAdmin(); state.adminReturn = null; }
    state.page = p;
    state.detail = d;
    state.query = state.supervisor = state.from = state.to = state.type = state.actor = state.city = state.cityUF = '';
    state.status = preset;
    state.cityExact = false;
    state.recordReturn = null;
    state.offsets = { clients: 0, records: 0, events: 0 };
    if (restore) {
        ({ query: state.query, supervisor: state.supervisor, from: state.from, to: state.to, status: state.status, city: state.city, cityUF: state.cityUF, cityExact: state.cityExact } = restore);
        state.offsets.records = restore.offset || 0;
    }
    state.menu = false;
    state.modal = null;
    await loadView();
    render();
}

export async function refreshList(key) {
    await ensureToken();
    let t = performance.now(), n = state.calls;
    if (key === 'events') {
        let es = paged(await pageRows('record_events', eventParams(state.detail), state.offsets.events), 'events', mapEvent);
        if (state.detail && state.page !== 'clientes')
            state.data.records[0].events = es;
        else
            state.events = es;
    }
    else if (key === 'clients') {
        state.clientMap.clear();
        setClients(await pageRows('clients', addSearch({ select: clientSelect, order: 'name.asc,id.asc' }, state.query), state.offsets.clients));
    }
    else {
        if (!['clientes','cliente-ficha'].includes(state.page))
            state.clientMap.clear();
        let p = ['clientes','cliente-ficha'].includes(state.page) ? recordParams({ client: state.detail, kind: isOps() ? '' : 'atendimento', filters: false }) : recordParams({ kind: state.page === 'relatorios' ? '' : state.page });
        if (state.page === 'cliente-ficha') p.supervisor_id = 'eq.' + state.user;
        state.data.records = paged(await pageRows('records', p, state.offsets.records), 'records', mapRecord);
    }
    markTiming(t, n);
    render();
}
