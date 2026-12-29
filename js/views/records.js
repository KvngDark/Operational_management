/** Listagem e detalhes de atendimentos e ocorrências. */
import { canChangeRecordStatus, canExecuteRecord, canReturnPending, canScheduleRecord, clientName, isOps, name, visibleRecords } from '../core/permissions.js?v=7.0.3';
import { state } from '../core/state.js?v=7.0.3';
import { date, esc, kinds, scheduledDate } from '../utils/formatters.js?v=7.0.3';
import { addressPanel, btn, cityLabel, field, filterbar, heading, pager, panel, pill, table, timeline } from './components.js?v=7.0.3';

export function filtered() {
    return state.data.records;
}

function executionButtons(record) {
    if (!canChangeRecordStatus(record)) return '';
    const transition = canReturnPending(record)
        ? btn('Retornar para pendente', 'return-pending:' + record.id)
        : btn(record.status === 'pendente' ? (record.kind === 'atendimento' ? 'Iniciar atendimento' : 'Iniciar ocorrência') : 'Marcar pendente', 'status:' + record.id);
    return transition + btn(record.kind === 'atendimento' ? '✓ Concluir atendimento' : '✓ Dar baixa', 'close:' + record.id, true);
}

/** Continuidade de campo: apenas os relatos autorizados de visitas anteriores. */
function previousReportsPanel(record) {
    if (isOps() || !canExecuteRecord(record) || record.kind !== 'atendimento') return '';
    const rows = record.previousReports || [];
    const body = record.previousReportsError
        ? `<p class="notice" role="alert">${esc(record.previousReportsError)}</p>`
        : rows.length
            ? `<ol class="timeline">${rows.map(r => `<li class="event"><h3>Relato do atendimento</h3><div class="muted">${esc(r.actor_name)} · ${esc(date(r.created_at))}</div><p style="white-space:pre-wrap">${esc(r.body)}</p></li>`).join('')}</ol>`
            : '<p class="muted">Nenhum relato de visita anterior disponível.</p>';
    return panel('Relatos de visitas anteriores', `<div class="panelbody"><p class="muted">Até 10 relatos recentes deste cliente, para orientar a próxima visita. O histórico completo dos demais supervisores continua restrito.</p>${body}</div>`);
}

export function recordPage() {
    let r = visibleRecords().find(x => x.id === state.detail);
    if (!r)
        return heading(state.page === 'atendimento' ? 'Atendimentos' : 'Ocorrências', 'Pesquise por cidade, bairro e status para localizar chamados na mesma região.', isOps() ? btn('＋ ' + (state.page === 'atendimento' ? 'Novo atendimento' : 'Nova ocorrência'), 'new:' + state.page, true) : '') + filterbar() + panel('Registros encontrados', table(state.data.records, true) + pager('records', state.data.records, state.more.records));
    return btn('← Voltar aos registros', 'back-record:' + r.kind) + heading(clientName(r.client), kinds[r.kind] + ' · criado em ' + date(r.created) + (isOps() ? ' por ' + name(r.author) : ''), pill(r.status) + executionButtons(r) + (canScheduleRecord(r) ? btn(r.scheduled ? 'Reagendar' : 'Definir agendamento', 'reschedule:' + r.id) : '') + (isOps() ? btn('Remover registro', 'archive-record:' + r.id) : '')) + `<div class="split"><div>${panel('Publicação original', `<div class="panelbody">${r.kind === 'atendimento' ? `<div class="schedule-info"><span class="muted">Agendado para (horário de Brasília)</span><strong>${esc(scheduledDate(r.scheduled))}</strong></div>` : ''}<p class="muted">Supervisor: ${esc(name(r.supervisor))}</p><p class="muted">Cidade / Bairro: ${esc(cityLabel(r.client))}</p><p class="description" style="margin:14px 0">${esc(r.description)}</p><p class="muted">▣ Conteúdo original preservado</p><div style="margin-top:16px">${btn('Abrir ficha do cliente', 'client:' + r.client)} ${state.clientMap.get(r.client)?.city ? btn('Chamados em aberto nesta cidade', 'nearby:' + r.client) : ''}</div></div>`)}${!isOps() && state.clientMap.get(r.client) ? panel('Dados do cliente', `<div class="panelbody"><p>Telefone: ${esc(state.clientMap.get(r.client).phone)}</p></div>` + addressPanel(state.clientMap.get(r.client))) : ''}${previousReportsPanel(r)}${canExecuteRecord(r) ? panel('Adicionar observação', `<div class="panelbody"><form id="observation">${field('Observação *', '<textarea required maxlength="12000" name="body" placeholder="Ex.: material faltando, cliente ausente, serviço realizado…"></textarea>')}<input type="hidden" name="id" value="${r.id}"><button class="btn primary" style="margin-top:12px">Publicar observação</button></form></div>`) : ''}</div>${panel('Linha do tempo', `<div class="panelbody">${timeline(r.events)}</div>${pager('events', r.events, state.more.events)}`)}</div>`;
}
