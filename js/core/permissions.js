/** Permissões de apresentação e seletores de dados. A autorização real pertence ao Supabase. */
import { state } from './state.js?v=6.3.2';

export const me = () => state.data.people.find(p => p.id === state.user);

export const name = id => state.data.people.find(p => p.id === id)?.name || '—';

export const clientName = id => state.clientMap.get(id)?.name || '—';

export const visibleClients = () => state.data.clients;

export const visibleRecords = () => state.data.records;

export const allEvents = () => visibleRecords().flatMap(r => r.events.map(e => ({ ...e, record: r }))).sort((a, b) => b.at.localeCompare(a.at));

export const isOps = () => me()?.role === 'operacional';

/** Exceção de escrita: somente um atendimento próprio em andamento. O banco revalida. */
export const canReturnPending = record => me()?.role === 'supervisor' && me()?.active === true
    && !!record && record.kind === 'atendimento' && record.supervisor === state.user
    && record.status === 'em_andamento';

export const isAdmin = () => me()?.role === 'administrador' && me()?.active === true;
export const isSuperAdmin = () => me()?.role === 'superadministrador' && me()?.active === true;
export const isManagement = () => isAdmin() || isSuperAdmin();
export const allowedPage = p => {
    if (isAdmin()) return ['dashboard','usuarios','admin-atendimentos','admin-detalhe','admin-clientes','configuracoes'].includes(p);
    if (isSuperAdmin()) return ['dashboard','administradores','configuracoes'].includes(p);
    if (isOps()) return ['dashboard','clientes','atendimento','ocorrencia','relatorios','usuarios'].includes(p);
    return me()?.role === 'supervisor' && ['dashboard','atendimento','cliente-ficha'].includes(p);
};
