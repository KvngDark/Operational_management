/** Painel da empresa, perfis individuais e acompanhamento de atendimentos. */
import { state } from '../core/state.js';
import { SIZE } from '../config.js';
import { date, esc, labels, statuses, roleLabel } from '../utils/formatters.js';
import { btn, empty, heading, metric, panel, pill } from '../views/components.js';

const count = value => Number(value || 0).toLocaleString('pt-BR');
const table = (headers, rows) => rows.length ? `<div class="tablewrap"><table><thead><tr>${headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>` : empty();
const td = value => `<td>${esc(value)}</td>`;
export const activeLabel = p => `<span class="pill ${p.active ? 'concluido' : 'pendente'}">${p.active ? 'Ativo' : 'Inativo'}</span>`;
const cards = s => `<div class="cards">${metric('Pendentes', count(s.pending), '◷', 'amber', 'admin-status:pendente')}${metric('Em andamento', count(s.progress), '↻', 'blue', 'admin-status:em_andamento')}${metric('Concluídos', count(s.done), '✓', 'green', 'admin-status:concluido')}${metric('Total de atendimentos', count(s.total), '▤', '', 'admin-status:todos')}</div>`;
const stat = (label, value) => `<div class="metric admin-stat"><span class="metrichead">${esc(label)}</span><strong>${count(value)}</strong></div>`;
function pagination(history = false) {
    const a = state.admin, offset = history ? a.historyOffset : a.offset, more = history ? a.historyMore : a.more;
    const action = history ? 'admin-history' : 'admin-page';
    return `<div class="admin-pagination"><span class="muted">Página ${Math.floor(offset / SIZE) + 1}</span>${offset > 0 ? btn('Anterior', action + ':prev') : ''}${more ? btn('Próxima', action + ':next') : ''}</div>`;
}
export function peopleView(superadmin = false) {
    const a = state.admin;
    const rows = a.people.map(p => `<tr>${td(p.name)}${td(roleLabel(p.role))}<td>${activeLabel(p)}</td>${superadmin ? '' : `<td>${btn('Ver painel', 'admin-employee:' + p.id)}</td>`}</tr>`);
    return heading(superadmin ? 'Administradores da empresa' : 'Funcionários', superadmin ? 'Contas administrativas desta instalação.' : 'Selecione um funcionário para consultar seu desempenho e histórico de atendimentos.') + panel(superadmin ? 'Administradores' : 'Equipe', `<form id="admin-search" class="admin-filters"><label class="field">Nome<input name="search" maxlength="120" placeholder="Pesquisar por nome" value="${esc(a.search)}"></label><button class="btn primary">Pesquisar</button></form>${table(superadmin ? ['Nome','Função','Situação'] : ['Nome','Função','Situação','Ações'], rows)}${pagination()}<p class="admin-footnote">Criação de contas pelo Supabase nesta versão. Gerenciamento de usuários pelo painel: fase 6.3.</p>`);
}
function appointments() {
    const a = state.admin;
    const rows = a.records.map(r => `<tr>${td(r.client_name)}${td([r.city,r.state].filter(Boolean).join(' / '))}${td(r.supervisor_name)}${td(r.author_name)}<td>${pill(r.status)}</td>${td(date(r.created_at))}<td>${btn('Abrir', 'admin-record:' + r.id)}</td></tr>`);
    return panel('Atendimentos', `<div class="admin-filters"><label class="field">Status<select id="admin-status"><option value="">Todos</option>${Object.entries(statuses).map(([v,l]) => `<option value="${v}" ${a.status===v?'selected':''}>${esc(l)}</option>`).join('')}</select></label>${btn('Limpar filtro','admin-status:todos')}</div>${table(['Cliente','Cidade','Supervisor','Criado por','Status','Criado em',''], rows)}${pagination()}`);
}
export function adminDashboard() {
    const s = state.admin.summary;
    const employee = s.employee;
    const total = Number(s.total || 0), pct = total ? Math.round(Number(s.done || 0) / total * 100) : 0;
    return heading(employee ? 'Painel de ' + employee.name : state.page==='admin-atendimentos' ? 'Atendimentos da empresa' : 'Visão geral da empresa', employee ? roleLabel(employee.role) + ' · ' + (employee.active ? 'Conta ativa' : 'Conta inativa') : 'Acompanhe os resultados da operação.', employee ? btn('Voltar à equipe','go:usuarios') : btn('Ver funcionários','go:usuarios',true)) +
        `<section class="dashboard-intro"><div><span class="intro-kicker">${employee?'Desempenho individual':'Painel administrativo'}</span><h2>${employee?'Atividades do funcionário':'Indicadores da empresa'}</h2><p>${employee?'Atendimentos atribuídos ou criados pelo funcionário, sem duplicidade.':'Todos os atendimentos não arquivados.'}</p></div><div class="intro-stat"><span>Taxa de conclusão</span><strong>${pct}%</strong><div class="intro-track"><div class="intro-fill" style="width:${pct}%"></div></div><span class="intro-caption">${count(s.done)} de ${count(s.total)}</span></div></section>` + cards(s) +
        `<div class="cards">${employee ? stat('Atribuídos ao funcionário',s.assigned)+stat('Criados pelo funcionário',s.created) : ''}${stat('Baixas registradas'+(employee?' pelo funcionário':''),s.closed_by)}${stat('Observações e motivos'+(employee?' do funcionário':''),s.notes_by)}</div>` + appointments();
}
export function adminRecord() {
    const r = state.admin.detail;
    if (!r) return empty();
    const history = r.history.map(e => `<div class="admin-event"><div><strong>${esc(labels[e.event_type] || e.event_type)}</strong> <span class="muted">${esc(date(e.created_at))}</span></div><small>${esc(e.actor_name)} · ${esc(roleLabel(e.actor_role))}</small><p>${esc(e.body)}</p>${e.old_status && e.new_status ? `<div>${pill(e.old_status)} → ${pill(e.new_status)}</div>` : ''}</div>`).join('');
    return heading('Detalhes do atendimento', 'Consulta administrativa · sem alteração do registro original.',btn('Voltar','admin-back')) + panel(r.client_name, `<div class="panelbody"><div class="admin-meta">${pill(r.status)}<span>${esc([r.city,r.state].filter(Boolean).join(' / '))}</span><span>Supervisor: ${esc(r.supervisor_name)}</span><span>Autor: ${esc(r.author_name)}</span><span>Criado: ${esc(date(r.created_at))}</span>${r.closed_at?`<span>Concluído: ${esc(date(r.closed_at))}</span>`:''}</div><h3>Descrição</h3><p class="admin-description">${esc(r.description)}</p></div>`) + panel('Histórico', `<div class="panelbody">${history || empty()}</div>${pagination(true)}`);
}
export function adminSettings() {
    return heading('Configurações', 'Estrutura preparada para as próximas etapas de personalização.') + panel('Esta instalação', `<div class="panelbody"><p>Banco exclusivo da empresa · versão 6.2</p><p>Identidade visual, funções personalizadas e módulos serão liberados nas próximas versões.</p><p class="muted">Nesta etapa, o administrador acompanha a operação e consulta os funcionários. As contas são cadastradas pelo responsável técnico.</p></div>`);
}
