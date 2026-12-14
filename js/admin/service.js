/** Consultas administrativas. Os papéis são revalidados pelas RPCs. */
import { SIZE } from '../config.js?v=6.3.1';
import { state } from '../core/state.js?v=6.3.1';
import { rpc } from '../services/api.js?v=6.3.1';
import { isAdmin, isSuperAdmin } from '../core/permissions.js?v=6.3.1';

export function resetAdmin() {
    state.admin = { summary: {}, people: [], records: [], detail: null, offset: 0, historyOffset: 0, more: false, historyMore: false, search: '', createUser: false, editUser: '', status: '', employee: '' };
}

export async function loadAdminView() {
    const a = state.admin;
    const page = state.page;
    if (!isAdmin() && !isSuperAdmin()) throw Error('Sem permissão administrativa.');
    if (page === 'configuracoes') return;
    if (isSuperAdmin()) {
        if (page === 'dashboard') a.summary = await rpc('go62_platform', {});
        else if (page === 'administradores') await loadPeople(a);
        else throw Error('Página não autorizada.');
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
