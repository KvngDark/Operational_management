import { loadRoles } from './roles.js?v=6.4.0';
/** Consultas administrativas. Os papéis são revalidados pelas RPCs. */
import { SIZE } from '../config.js?v=6.4.0';
import { state } from '../core/state.js?v=6.4.0';
import { readPrivate, setPrivate } from '../services/addresses.js?v=6.4.0';
import { rpc } from '../services/api.js?v=6.4.0';
import { isAdmin, isSuperAdmin } from '../core/permissions.js?v=6.4.0';

export function resetAdmin() {
    state.admin = { roles: [], roleForm:false, roleEdit:'', roleBase:'operacional', roleDraft:'', assignUser:'', summary: {}, people: [], records: [], detail: null, client: null, clients: [], offset: 0, historyOffset: 0, more: false, historyMore: false, search: '', createUser: false, editUser: '', status: '', employee: '' };
}

export async function loadAdminView() {
    const a = state.admin;
    const page = state.page;
    if (!isAdmin() && !isSuperAdmin()) throw Error('Sem permissão administrativa.');
    if (page === 'configuracoes') return;
    if (page === 'funcoes' && isAdmin()) return loadRoles();
    if (isSuperAdmin()) {
        if (page === 'dashboard') a.summary = await rpc('go62_platform', {});
        else if (page === 'administradores') await loadPeople(a);
        else throw Error('Página não autorizada.');
        return;
    }
    // Contatos não permanecem no estado ao sair da ficha.
    a.client = null;
    a.clients = [];
    if (page !== 'admin-detalhe') a.detail = null;
    if (page === 'admin-clientes') {
        a.records = [];
        if (!state.detail) {
            const rows = await rpc('go632_clients', { p_search: a.search, p_offset: a.offset });
            a.more = rows.length > SIZE;
            a.clients = rows.slice(0,SIZE);
            return;
        }
        const id = state.detail;
        const [result, address] = await Promise.all([
            rpc('go632_client', { p_client: id, p_status: a.status, p_offset: a.offset }),
            readPrivate(id).then(value => ({value}), err => ({error:err.message}))
        ]);
        if (state.admin !== a || state.page !== page || state.detail !== id || !isAdmin()) return;
        a.client = result.client;
        a.summary = result.summary;
        a.more = result.records.length > SIZE;
        a.records = result.records.slice(0,SIZE);
        if (address.error) state.addressError = address.error;
        else setPrivate(id, address.value);
        return;
    }
    if (page === 'usuarios') {
        if (!state.detail) return loadPeople(a);
        a.employee = state.detail;
    }
    if (page === 'admin-detalhe') {
        a.detail = null;
        const detail = await rpc('go62_appointment', { p_id: state.detail, p_offset: a.historyOffset });
        a.historyMore = detail.history.length > SIZE;
        a.detail = { ...detail, history: detail.history.slice(0, SIZE) };
        return;
    }
    if (!['dashboard', 'admin-atendimentos', 'usuarios'].includes(page)) throw Error('Página não autorizada.');
    const employee = page === 'usuarios' ? a.employee : null;
    const [summary, rows] = await Promise.all([
        rpc('go62_dashboard', { p_employee: employee }),
        rpc('go62_appointments', { p_employee: employee, p_status: a.status, p_offset: a.offset })
    ]);
    a.summary = summary;
    a.more = rows.length > SIZE;
    a.records = rows.slice(0, SIZE);
}

async function loadPeople(a) {
    const rows = await rpc('go62_people', { p_search: a.search, p_offset: a.offset });
    a.more = rows.length > SIZE;
    a.people = rows.slice(0, SIZE);
}
