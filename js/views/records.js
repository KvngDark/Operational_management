/** Listagem e detalhes de atendimentos e ocorrências. */
import { canChangeRecordStatus, canExecuteRecord, canReturnPending, clientName, isOps, name, visibleRecords } from '../core/permissions.js?v=6.3.3';
import { state } from '../core/state.js?v=6.3.3';
import { date, esc, kinds } from '../utils/formatters.js?v=6.3.3';
import { addressPanel, btn, cityLabel, field, filterbar, heading, pager, panel, pill, table, timeline } from './components.js?v=6.3.3';

export function filtered() {
    return state.data.records;
}

function executionButtons(record) {
    if (!canChangeRecordStatus(record)) return '';
    const transition = canReturnPending(record)
        ? btn('Retornar para pendente', 'return-pending:' + record.id)
        : btn(record.status === 'pendente' ? (record.kind === 'atendimento' ? 'Iniciar atendimento' : 'Iniciar ocorrência') : 'Marcar pendente', 'status:' + record.id);
    return transition + btn('✓ Dar baixa', 'close:' + record.id, true);
}

export function recordPage() {
    let r = visibleRecords().find(x => x.id === state.detail);
    if (!r)
        return heading(state.page === 'atendimento' ? 'Atendimentos' : 'Ocorrências', 'Pesquise por cidade e status para localizar chamados na mesma região.', isOps() ? btn('＋ ' + (state.page === 'atendimento' ? 'Novo atendimento' : 'Nova ocorrência'), 'new:' + state.page, true) : '') + filterbar() + panel('Registros encontrados', table(state.data.records, true) + pager('records', state.data.records, state.more.records));
    return btn('← Voltar aos registros', 'back-record:' + r.kind) + heading(clientName(r.client), kinds[r.kind] + ' · criado em ' + date(r.created) + (isOps() ? ' por ' + name(r.author) : ''), pill(r.status) + executionButtons(r) + (isOps() ? btn('Remover registro', 'archive-record:' + r.id) : '')) + `<div class="split"><div>${panel('Publicação original', `<div class="panelbody"><p class="muted">Supervisor: ${esc(name(r.supervisor))}</p><p class="muted">Cidade / UF: ${esc(cityLabel(r.client))}</p><p class="description" style="margin:14px 0">${esc(r.description)}</p><p class="muted">▣ Conteúdo original preservado</p><div style="margin-top:16px">${btn('Abrir ficha do cliente', 'client:' + r.client)} ${state.clientMap.get(r.client)?.city ? btn('Chamados em aberto nesta cidade', 'nearby:' + r.client) : ''}</div></div>`)}${!isOps() && state.clientMap.get(r.client) ? panel('Dados do cliente', `<div class="panelbody"><p>Telefone: ${esc(state.clientMap.get(r.client).phone)}</p></div>` + addressPanel(state.clientMap.get(r.client))) : ''}${canExecuteRecord(r) ? panel('Adicionar observação', `<div class="panelbody"><form id="observation">${field('Observação *', '<textarea required maxlength="12000" name="body" placeholder="Ex.: material faltando, cliente ausente, serviço realizado…"></textarea>')}<input type="hidden" name="id" value="${r.id}"><button class="btn primary" style="margin-top:12px">Publicar observação</button></form></div>`) : ''}</div>${panel('Linha do tempo', `<div class="panelbody">${timeline(r.events)}</div>${pager('events', r.events, state.more.events)}`)}</div>`;
}
