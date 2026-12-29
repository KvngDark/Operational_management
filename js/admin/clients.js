/** Consulta de clientes pelo administrador, com contagens no banco e paginação. */
import { SIZE } from '../config.js?v=7.0.3';
import { state } from '../core/state.js?v=7.0.3';
import { date, esc, roleLabel, statuses, scheduledDate } from '../utils/formatters.js?v=7.0.3';
import { addressPanel, btn, empty, heading, panel, pill } from '../views/components.js?v=7.0.3';
import { statusCharts } from './charts.js?v=7.0.3';

const cell = value => `<td>${esc(value ?? '—')}</td>`;
const info = (label,value) => `<div><div class="muted">${esc(label)}</div><strong>${esc(value || 'Não informado')}</strong></div>`;
function table(headers, rows) {
    return rows.length ? `<div class="tablewrap"><table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>` : empty();
}
function pagination(a) {
    return `<div class="admin-pagination"><span class="muted">Página ${Math.floor(a.offset/SIZE)+1}</span>${a.offset>0?btn('Anterior','admin-page:prev'):''}${a.more?btn('Próxima','admin-page:next'):''}</div>`;
}
function list(a) {
    const rows = a.clients.map(c=>`<tr>${cell(c.name)}${cell([c.city,c.district].filter(Boolean).join(' / '))}${cell(c.creator_name)}${cell(date(c.created_at))}<td>${btn('Ver ficha','admin-client:'+c.id)}</td></tr>`);
    return heading('Clientes','Consulte a carteira de clientes e acompanhe seus atendimentos.') + panel('Clientes cadastrados', `<form id="admin-client-search" class="admin-filters"><label class="field">Pesquisar cliente<input name="search" value="${esc(a.search)}" maxlength="120" placeholder="Nome, telefone, cidade ou bairro"></label><button class="btn primary" type="submit">Buscar</button></form>${table(['Cliente','Cidade / Bairro','Cadastrado por','Data do cadastro','Ação'],rows)}${pagination(a)}`);
}
function detail(a) {
    const c = a.client;
    if (!c) return heading('Ficha do cliente','Consulta administrativa.',btn('Voltar aos clientes','go:admin-clientes'))+empty();
    const rows = a.records.map(r=>`<tr>${cell(r.supervisor_name)}${cell(r.author_name)}<td>${pill(r.status)}</td>${cell(scheduledDate(r.scheduled_at))}${cell(date(r.created_at))}${cell(r.closed_at?date(r.closed_at):'—')}<td>${btn('Abrir atendimento','admin-record:'+r.id)}</td></tr>`);
    return heading(c.name,'Ficha do cliente · consulta administrativa',btn('Voltar aos clientes','go:admin-clientes')) +
        panel('Dados cadastrais e contatos',`<div class="panelbody formgrid">${info('Telefone',c.phone)}${info('Cadastrado por',c.creator_name)}${info('Função atual do responsável',roleLabel(c.creator_role))}${info('Data do cadastro',date(c.created_at))}${info('Cidade / Bairro',[c.city,c.district].filter(Boolean).join(' / '))}</div>`+addressPanel(c)) +
        statusCharts(a.summary,a.status) +
        panel('Atendimentos deste cliente',`<div class="admin-filters"><label class="field">Status<select id="admin-status"><option value="">Todos</option>${Object.entries(statuses).map(([v,l])=>`<option value="${v}" ${a.status===v?'selected':''}>${esc(l)}</option>`).join('')}</select></label>${btn('Limpar filtro','admin-status:todos')}</div>${table(['Supervisor','Criado por','Status','Agendado para','Criado em','Concluído em','Ação'],rows)}${pagination(a)}`);
}
export function adminClients() {
    const a=state.admin;
    return state.detail ? detail(a) : list(a);
}
