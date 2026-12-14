/** Gerenciamento de contas: o servidor é a autoridade sobre as permissões. */
import { state } from '../core/state.js?v=6.3.4';
import { isAdmin, isSuperAdmin, isManagement } from '../core/permissions.js?v=6.3.4';
import { ensureToken } from '../services/auth.js?v=6.3.4';
import { request, rpc } from '../services/api.js?v=6.3.4';

export function accountRoles() {
    if (isSuperAdmin()) return ['administrador'];
    if (isAdmin()) return ['operacional', 'supervisor', 'administrador'];
    return [];
}
export function canEditAccount(person) {
    return !!person && person.id !== state.user && accountRoles().includes(person.role);
}
function validate(name, role) {
    if (!isManagement() || !accountRoles().includes(role)) throw Error('Função não autorizada.');
    if (!name || name.length > 150) throw Error('Informe um nome de até 150 caracteres.');
}
export async function createAccount(form) {
    const name = String(form.name || '').trim();
    const email = String(form.email || '').trim();
    const password = String(form.password || '');
    const role = String(form.role || '');
    validate(name, role);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) throw Error('Informe um e-mail válido.');
    if (password.length < 12 || new TextEncoder().encode(password).length > 72 || password !== form.confirm_password) throw Error('Confira as senhas: mínimo de 12 caracteres e máximo de 72 bytes.');
    if (form.confirm_email !== 'yes') throw Error('Confirme que o endereço de e-mail foi verificado.');
    await ensureToken();
    return (await request('/functions/v1/go63-create-user', { method: 'POST', body: { name, email, password, role, confirm_email: true } })).out;
}
export async function updateAccount(form) {
    const person = state.admin?.people.find(p => p.id === state.admin.editUser);
    if (!canEditAccount(person)) throw Error('Conta não autorizada.');
    const name = String(form.name || '').trim(), role = String(form.role || '');
    validate(name, role);
    if (!['true','false'].includes(form.active)) throw Error('Situação inválida.');
    return rpc('go63_update_user', { p_id: person.id, p_name: name, p_role: role, p_active: form.active === 'true' });
}
