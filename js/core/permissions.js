import { hasPermission, recordPermission } from './access.js?v=6.4.0';
/** Permissões de apresentação e seletores de dados. A autorização real pertence ao Supabase. */
import { state } from './state.js?v=6.4.0';

export const me = () => state.data.people.find(p => p.id === state.user);

export const name = id => state.data.people.find(p => p.id === id)?.name || '—';

export const clientName = id => state.clientMap.get(id)?.name || '—';

export const visibleClients = () => state.data.clients;

export const visibleRecords = () => state.data.records;

export const allEvents = () => visibleRecords().flatMap(r => r.events.map(e => ({ ...e, record: r }))).sort((a, b) => b.at.localeCompare(a.at));

export const isOps = () => me()?.role === 'operacional';

/** Execução de atendimentos pelo supervisor responsável; ocorrências permanecem no operacional. */
export function canExecuteRecord(record) {
    const person = me();
    if (!person?.active || !record || record.archived_at || record.archivedAt) return false;
    if (record.kind === 'atendimento') return person.role === 'supervisor' && record.supervisor === state.user;
    return record.kind === 'ocorrencia' && person.role === 'operacional';
}

export const canReturnPending = record => canExecuteRecord(record)
    && record.kind === 'atendimento' && record.status === 'em_andamento' && hasPermission('appointment_pending');

export const canChangeRecordStatus = record => canExecuteRecord(record)
    && ['pendente', 'em_andamento'].includes(record.status)
    && hasPermission(record.kind==='atendimento' ? (record.status==='pendente'?'appointment_start':'appointment_pending') : 'occurrence_status');

export const canObserve = r => canExecuteRecord(r) && hasPermission(recordPermission(r.kind,'observe'));
export const canClose = r => canExecuteRecord(r) && ['pendente','em_andamento'].includes(r.status) && hasPermission(recordPermission(r.kind,'close')); 

export const isAdmin = () => me()?.role === 'administrador' && me()?.active === true;
export const isSuperAdmin = () => me()?.role === 'superadministrador' && me()?.active === true;
export const isManagement = () => isAdmin() || isSuperAdmin();
export const allowedPage = p => {
    if (isAdmin()) return ['dashboard','usuarios','admin-atendimentos','admin-detalhe','admin-clientes','configuracoes','funcoes'].includes(p);
    if (isSuperAdmin()) return ['dashboard','administradores','configuracoes'].includes(p);
    if (isOps()) return ['dashboard','clientes','atendimento','ocorrencia','relatorios','usuarios'].includes(p);
    return me()?.role === 'supervisor' && ['dashboard','atendimento','cliente-ficha'].includes(p);
};
