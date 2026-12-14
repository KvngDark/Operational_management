import { assignmentForm, eligible } from './roles.js?v=6.4.0';
/** Painel da empresa, perfis individuais e acompanhamento de atendimentos. */
import { accountRoles, canEditAccount } from './accounts.js?v=6.4.0';
import { statusCharts, activityChart } from './charts.js?v=6.4.0';
import { state } from '../core/state.js?v=6.4.0';
import { SIZE } from '../config.js?v=6.4.0';
import { date, esc, eventLabel, statuses, roleLabel } from '../utils/formatters.js?v=6.4.0';
import { btn, empty, heading, panel, pill } from '../views/components.js?v=6.4.0';

const table = (headers, rows) => rows.length ? `<div class="tablewrap"><table><thead><tr>${headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>` : empty();
const td = value => `<td>${esc(value)}</td>`;
export const activeLabel = p => `<span class="pill ${p.active ? 'concluido' : 'pendente'}">${p.active ? 'Ativo' : 'Inativo'}</span>`;
// Indicadores visuais em charts.js.
function pagination(history = false) {
    const a = state.admin, offset = history ? a.historyOffset : a.offset, more = history ? a.historyMore : a.more;
    const action = history ? 'admin-history' : 'admin-page';
    return `<div class="admin-pagination"><span class="muted">Página ${Math.floor(offset / SIZE) + 1}</span>${offset > 0 ? btn('Anterior', action + ':prev') : ''}${more ? btn('Próxima', action + ':next') : ''}</div>`;
}
function roleOptions(selected) {
    return accountRoles().map(role => `<option value="${esc(role)}" ${role===selected?'selected':''}>${esc(roleLabel(role))}</option>`).join('');
}
function accountForm(a, superadmin) {
    if (a.editUser) {
        const p = a.people.find(row => row.id === a.editUser);
        if (!canEditAccount(p)) return '';
        return panel('Editar conta', `<form id="admin-edit-account" class="account-form panelbody"><p class="muted">${esc(p.email || '')} · O histórico será preservado.</p><div class="account-grid"><label class="field">Nome<input name="name" value="${esc(p.name)}" required maxlength="150"></label><label class="field">Função<select name="role">${roleOptions(p.role)}</select></label><label class="field">Situação<select name="active"><option value="true" ${p.active?'selected':''}>Ativa</option><option value="false" ${!p.active?'selected':''}>Desativada</option></select></label></div><p class="muted">Alterar o perfil base ou desativar uma conta não transfere atendimentos. Se houver uma função personalizada, desvincule-a antes de mudar o perfil base. Confira os chamados em aberto antes de salvar.</p><div class="btns"><button class="btn primary" type="submit">Salvar alterações</button>${btn('Cancelar','admin-account-cancel')}</div></form>`);
    }
    if (!a.createUser) return '';
    return panel(superadmin?'Cadastrar administrador':'Cadastrar usuário', `<form id="admin-create-account" class="account-form panelbody"><div class="account-grid"><label class="field">Nome completo<input name="name" required maxlength="150" autocomplete="off"></label><label class="field">E-mail de acesso<input type="email" name="email" required maxlength="254" autocomplete="off"></label><label class="field">Função<select name="role">${roleOptions()}</select></label><label class="field">Senha inicial<input type="password" name="password" required minlength="12" maxlength="72" autocomplete="new-password"></label><label class="field">Confirmar senha<input type="password" name="confirm_password" required minlength="12" maxlength="72" autocomplete="new-password"></label></div><label class="account-check"><input type="checkbox" name="confirm_email" value="yes" required> Confirmei que este endereço pertence ao funcionário.</label><p class="muted">Use uma senha forte e entregue-a por canal seguro. Oriente o funcionário a alterá-la no primeiro acesso. O e-mail é confirmado pelo responsável, sem envio automático de convite.</p><div class="btns"><button class="btn primary" type="submit">Criar conta</button>${btn('Cancelar','admin-account-cancel')}</div></form>`);
}
export function peopleView(superadmin = false) {
    const a = state.admin;
    const rows = a.people.map(p => `<tr>${td(p.name)}${td(p.email || '—')}${td(p.custom_role_name ? p.custom_role_name+' · '+roleLabel(p.role) : roleLabel(p.role))}<td>${activeLabel(p)}</td><td><div class="btns">${superadmin ? '' : btn('Ver painel', 'admin-employee:' + p.id)}${!superadmin && eligible(p)?btn('Permissões','admin-role-assign:'+p.id):''}${canEditAccount(p)?btn('Editar', 'admin-account-edit:' + p.id):'<span class="muted">Sua conta</span>'}</div></td></tr>`);
    return heading(superadmin ? 'Administradores da empresa' : 'Funcionários e administradores', superadmin ? 'Gerencie as contas administrativas desta instalação.' : 'Cadastre usuários, ajuste funções e acompanhe o desempenho da equipe.', btn(superadmin?'Novo administrador':'Novo usuário','admin-account-new',true)) + accountForm(a,superadmin) + (!superadmin?assignmentForm(a):'') + panel(superadmin ? 'Administradores' : 'Equipe', `<form id="admin-search" class="admin-filters"><label class="field">Nome ou e-mail<input name="search" maxlength="120" placeholder="Pesquisar usuário" value="${esc(a.search)}"></label><button class="btn primary">Pesquisar</button></form>${table(['Nome','E-mail','Função','Situação','Ações'], rows)}${pagination()}<p class="admin-footnote">Contas desativadas perdem acesso aos dados, sem apagar o histórico. A conta do superadministrador é protegida.</p>`);
}
function appointments() {
    const a = state.admin;
    const rows = a.records.map(r => `<tr>${td(r.client_name)}${td([r.city,r.state].filter(Boolean).join(' / '))}${td(r.supervisor_name)}${td(r.author_name)}<td>${pill(r.status)}</td>${td(date(r.created_at))}<td>${btn('Abrir', 'admin-record:' + r.id)}</td></tr>`);
    return panel('Atendimentos', `<div class="admin-filters"><label class="field">Status<select id="admin-status"><option value="">Todos</option>${Object.entries(statuses).map(([v,l]) => `<option value="${v}" ${a.status===v?'selected':''}>${esc(l)}</option>`).join('')}</select></label>${btn('Limpar filtro','admin-status:todos')}</div>${table(['Cliente','Cidade','Supervisor','Criado por','Status','Criado em',''], rows)}${pagination()}`);
}
export function adminDashboard() {
    const s = state.admin.summary;
    const employee = s.employee;
    return heading(employee ? 'Painel de ' + employee.name : state.page==='admin-atendimentos' ? 'Atendimentos da empresa' : 'Visão geral da empresa', employee ? roleLabel(employee.role) + ' · ' + (employee.active ? 'Conta ativa' : 'Conta inativa') : 'Acompanhe os resultados da operação.', employee ? btn('Voltar à equipe','go:usuarios') : btn('Ver clientes','go:admin-clientes') + btn('Ver funcionários','go:usuarios') + btn('Novo usuário','admin-account-shortcut',true)) +
        statusCharts(s,state.admin.status) + activityChart(s,employee) + appointments();
}
export function adminRecord() {
    const r = state.admin.detail;
    if (!r) return empty();
    const history = r.history.map(e => `<div class="admin-event"><div><strong>${esc(eventLabel(e.event_type, e.is_visit_report))}</strong> <span class="muted">${esc(date(e.created_at))}</span></div><small>${esc(e.actor_name)} · ${esc(roleLabel(e.actor_role))}</small><p>${esc(e.body)}</p>${e.old_status && e.new_status ? `<div>${pill(e.old_status)} → ${pill(e.new_status)}</div>` : ''}</div>`).join('');
    return heading('Detalhes do atendimento', 'Consulta administrativa · sem alteração do registro original.',btn('Voltar','admin-back') + (r.client_id ? btn('Ficha do cliente','admin-client:' + r.client_id) : '')) + panel(r.client_name, `<div class="panelbody"><div class="admin-meta">${pill(r.status)}<span>${esc([r.city,r.state].filter(Boolean).join(' / '))}</span><span>Supervisor: ${esc(r.supervisor_name)}</span><span>Autor: ${esc(r.author_name)}</span><span>Criado: ${esc(date(r.created_at))}</span>${r.closed_at?`<span>Concluído: ${esc(date(r.closed_at))}</span>`:''}</div><h3>Descrição</h3><p class="admin-description">${esc(r.description)}</p></div>`) + panel('Histórico', `<div class="panelbody">${history || empty()}</div>${pagination(true)}`);
}
export function adminSettings() {
    return heading('Configurações', 'Estrutura preparada para as próximas etapas de personalização.') + panel('Esta instalação', `<div class="panelbody"><p>Banco exclusivo da empresa · versão 6.4.0</p><p>Identidade visual e módulos serão liberados nas próximas versões.</p><p class="muted">Gerencie contas e funções na área de Funcionários. Configure funções e permissões pelo menu Funções.</p></div>`);
}
