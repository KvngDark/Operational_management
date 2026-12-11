/** Permissões de apresentação e seletores de dados. A autorização real pertence ao Supabase. */
import { state } from './state.js';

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

export const allowedPage = p => isOps() || ['dashboard', 'atendimento'].includes(p);
