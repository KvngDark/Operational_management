/** Catálogo de ações configuráveis. Consultas e escopo de dados permanecem no perfil base. */
import { state } from './state.js?v=6.4.0';
import { rpc } from '../services/api.js?v=6.4.0';

export const catalog = Object.freeze({
    operacional: Object.freeze({
        client_create:'Cadastrar clientes', client_edit:'Editar clientes', client_archive:'Remover (arquivar) clientes',
        appointment_create:'Criar atendimentos', appointment_archive:'Remover (arquivar) atendimentos',
        occurrence_create:'Criar ocorrências', occurrence_archive:'Remover (arquivar) ocorrências',
        occurrence_observe:'Adicionar observações em ocorrências', occurrence_status:'Alterar status de ocorrências', occurrence_close:'Concluir ocorrências'
    }),
    supervisor: Object.freeze({
        appointment_observe:'Adicionar observações nos próprios atendimentos', appointment_start:'Iniciar atendimentos',
        appointment_pending:'Retornar atendimentos para pendente', appointment_close:'Concluir atendimentos'
    })
});
export const recordPermission = (kind, action) => kind==='atendimento'?'appointment_'+action:kind==='ocorrencia'?'occurrence_'+action:'';
export function hasPermission(key) {
    const person = state.data.people.find(p=>p.id===state.user);
    return !!person?.active && state.access?.base_role===person.role && Object.hasOwn(catalog[person.role] || {}, key) && state.access.permissions.includes(key);
}
export async function loadAccess() {
    state.access = null;
    const person = state.data.people.find(p=>p.id===state.user);
    if (!person || !catalog[person.role]) return;
    const result = await rpc('go64_my_permissions',{});
    if (result?.base_role!==person.role || !Array.isArray(result.permissions)) throw Error('Permissões indisponíveis. Entre novamente.');
    state.access = result;
}
