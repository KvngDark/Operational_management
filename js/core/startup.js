/** Login com uma única RPC inicial após a autenticação. Sem persistência de dados. */
import { SIZE } from '../config.js?v=7.0.1';
import { state } from './state.js?v=7.0.1';
import { resetAdmin } from '../admin/service.js?v=7.0.1';
import { request, rpc } from '../services/api.js?v=7.0.1';
import { acceptSession, clearSession, resetIdle } from '../services/auth.js?v=7.0.1';
import { mapRecord, mapEvent } from '../services/data.js?v=7.0.1';
import { render } from '../views/layout.js?v=7.0.1';

const roles = ['operacional','supervisor','administrador','superadministrador'];
const object = v => v && typeof v === 'object' && !Array.isArray(v);
export function hydrateStartup(data, userId) {
    if (!object(data) || !Array.isArray(data.people) || !object(data.summary) ||
        !Array.isArray(data.records) || !Array.isArray(data.events)) throw Error('Resposta inicial inválida.');
    const profile = data.people.find(p => p.id === userId && p.active === true && roles.includes(p.role));
    if (!profile || profile.role !== data.role) throw Error('Conta sem perfil ativo ou resposta inicial inválida.');
    state.data.people = data.people;
    state.user = profile.id;
    state.page = 'dashboard';
    state.detail = '';
    state.menu = false;
    state.modal = null;
    state.query = state.supervisor = state.from = state.to = state.type = state.actor = state.city = state.cityUF = state.status = '';
    state.cityExact = false;
    if (['administrador','superadministrador'].includes(profile.role)) {
        resetAdmin();
        state.admin.summary = data.summary;
        state.admin.more = data.records.length > SIZE;
        state.admin.records = data.records.slice(0,SIZE);
    } else {
        state.summary = data.summary;
        state.summaryCache = { at: Date.now(), value: data.summary };
        state.data.records = data.records.map(mapRecord);
        state.events = data.events.map(mapEvent);
    }
}

export async function loginAndLoad(email, password) {
    clearSession();
    const start = performance.now(), calls = state.calls;
    try {
        const {out} = await request('/auth/v1/token?grant_type=password', {method:'POST',auth:false,body:{email,password}});
        acceptSession(out);
        const authenticated = performance.now();
        const userId = state.session?.user?.id;
        if (!userId) throw Error('Sessão inválida.');
        const data = await rpc('go70_bootstrap', {});
        if (state.session?.user?.id !== userId) throw Error('Sessão encerrada.');
        hydrateStartup(data, userId);
        const ready = performance.now();
        state.loginTiming = `Até dados prontos: ${Math.round(ready-start)} ms · autenticação: ${Math.round(authenticated-start)} ms · consulta inicial: ${Math.round(ready-authenticated)} ms · ${state.calls-calls} requisição(ões) da aplicação. Não inclui a pintura final da tela.`;
        render();
        resetIdle();
    } catch (e) {
        clearSession();
        throw e;
    }
}
