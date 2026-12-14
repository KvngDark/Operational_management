/** Funções personalizadas: catálogo limitado ao perfil base. O banco é a autoridade. */
import { state } from '../core/state.js?v=6.4.0';
import { isAdmin } from '../core/permissions.js?v=6.4.0';
import { rpc } from '../services/api.js?v=6.4.0';
import { esc, roleLabel } from '../utils/formatters.js?v=6.4.0';
import { btn, heading, panel, empty } from '../views/components.js?v=6.4.0';
import { catalog } from '../core/access.js?v=6.4.0';

const assertAdmin = () => { if (!isAdmin()) throw Error('Sem permissão administrativa.'); };
export const eligible = p => ['operacional','supervisor'].includes(p?.role);
export async function loadRoles() {
    assertAdmin();
    const rows = await rpc('go64_roles', {});
    if (!Array.isArray(rows)) throw Error('Resposta inesperada de funções.');
    state.admin.roles = rows;
}
export async function saveRole(form, checked) {
    assertAdmin();
    const base = String(form.base || ''), name = String(form.name || '').trim();
    const allowed = catalog[base];
    if (!allowed || !name || name.length > 80 || !checked.every(k => Object.hasOwn(allowed,k))) throw Error('Nome ou permissões inválidos.');
    const id = state.admin.roleEdit || null;
    if (id && !state.admin.roles.some(r => r.id===id && r.base_role===base)) throw Error('Função inválida.');
    return rpc('go64_save_role', {p_id:id,p_name:name,p_base:base,p_permissions:[...new Set(checked)]});
}
export async function assignRole(personId, roleId) {
    assertAdmin();
    const p = state.admin.people.find(p => p.id===personId);
    if (!eligible(p)) throw Error('Conta não elegível.');
    if (roleId && !state.admin.roles.some(r => r.id===roleId && r.base_role===p.role)) throw Error('Função incompatível.');
    return rpc('go64_assign_role',{p_user:personId,p_role:roleId || null});
}
export async function deleteRole(id) {
    assertAdmin();
    if (!state.admin.roles.some(r => r.id===id && Number(r.members)===0)) throw Error('Desvincule os funcionários antes de excluir.');
    return rpc('go64_delete_role',{p_id:id});
}
export function rolePage() {
    const a = state.admin;
    const selected = a.roles.find(r => r.id===a.roleEdit);
    const base = selected?.base_role || a.roleBase || 'operacional';
    const rows = a.roles.map(r => `<tr><td>${esc(r.name)}</td><td>${esc(roleLabel(r.base_role))}</td><td>${r.permissions.length}</td><td>${Number(r.members)||0}</td><td><div class="btns">${btn('Editar','admin-role-edit:'+r.id)}${Number(r.members)===0?btn('Excluir','admin-role-delete:'+r.id):''}</div></td></tr>`).join('');
    const form = !a.roleForm ? '' : panel(selected?'Editar função':'Nova função',`<form id="admin-role-form" class="panelbody account-form"><div class="account-grid"><label class="field">Nome da função<input name="name" maxlength="80" required value="${esc(selected?.name || a.roleDraft || '')}" placeholder="Ex.: Técnico de campo"></label><label class="field">Perfil base<select id="role-base" name="base" ${selected?'disabled':''}>${Object.keys(catalog).map(k=>`<option value="${k}" ${base===k?'selected':''}>${esc(roleLabel(k))}</option>`).join('')}</select>${selected?`<input type="hidden" name="base" value="${esc(base)}">`:''}</label></div><p class="muted">Selecione as ações permitidas. Nenhuma seleção cria uma função de consulta, com o mesmo alcance de dados do perfil base.</p><div class="role-checks">${Object.entries(catalog[base]).map(([k,label])=>`<label class="role-check"><input type="checkbox" name="permission" value="${k}" ${selected?.permissions.includes(k)?'checked':''}>${esc(label)}</label>`).join('')}</div><p class="muted">Alterações afetam todos os funcionários vinculados à função. A leitura, o histórico e a segurança do perfil base são preservados.</p><div class="btns"><button class="btn primary" type="submit">Salvar função</button>${btn('Cancelar','admin-role-cancel')}</div></form>`);
    return heading('Funções e permissões','Personalize as ações da equipe, sem ampliar o acesso do perfil base.',btn('Nova função','admin-role-new',true))+panel('Perfis base','<div class="panelbody"><p>Operacional: organização de clientes e chamados; Supervisor: execução dos próprios atendimentos. Os perfis administrativos continuam fixos.</p><p>Vincule uma função em Funcionários → Permissões. Sem função personalizada, o funcionário mantém as permissões padrão.</p></div>',btn('Funcionários','go:usuarios'))+form+panel('Funções personalizadas',rows?`<div class="tablewrap"><table><thead><tr><th>Função</th><th>Perfil base</th><th>Ações permitidas</th><th>Funcionários</th><th>Ações</th></tr></thead><tbody>${rows}</tbody></table></div>`:empty());
}
export function assignmentForm(a) {
    const p = a.people.find(p=>p.id===a.assignUser);
    if (!eligible(p)) return '';
    const roles = (a.roles || []).filter(r=>r.base_role===p.role);
    return panel('Permissões de '+p.name,`<form class="panelbody account-form" id="admin-role-assignment"><p>Perfil base: ${esc(roleLabel(p.role))}</p><label class="field">Função personalizada<select name="role"><option value="">Permissões padrão do perfil base</option>${roles.map(r=>`<option value="${esc(r.id)}" ${p.custom_role_id===r.id?'selected':''}>${esc(r.name)}</option>`).join('')}</select></label><p class="muted">A opção padrão restaura todas as ações do perfil base. Revise a seleção antes de salvar.</p><div class="btns"><button class="btn primary" type="submit">Salvar permissões</button>${btn('Cancelar','admin-role-unselect')}</div></form>`);
}
