/** Login com uma única RPC inicial após a autenticação. Sem persistência de dados. */
import { SIZE } from '../config.js?v=7.0.2';
import { state } from './state.js?v=7.0.2';
import { resetAdmin } from '../admin/service.js?v=7.0.2';
import { request, rpc } from '../services/api.js?v=7.0.2';
import { acceptSession, clearSession, resetIdle } from '../services/auth.js?v=7.0.2';
import { mapRecord, mapEvent } from '../services/data.js?v=7.0.2';
import { render } from '../views/layout.js?v=7.0.2';

const roles = ['operacional','supervisor','administrador','superadministrador'];
const object = v => v && typeof v === 'object' && !Array.isArray(v);
export function hydrateStartup(data, userId) {
    if (!object(data) || !Array.isArray(data.people) || !object(data.summary) ||
        !Array.isArray(data.records) || !Array.isArray(data.events)) throw Error('Resposta inicial inválida.');
    const profile = data.people.find(p => p.id === userId && p.active === true && roles.includes(p.role));
    if (!profile) throw Error('Conta sem perfil ativo.');
    if (profile.role !== data.role) throw Error('Resposta inicial inválida.');
    state.data.people = data.people;
    state.user = profile.id;
    state.page = 'dashboard';
    state.detail = '';
    state.menu = false;
    state.modal = null;
    state.query = state.supervisor = state.from = state.to = state.type = state.actor = state.city = state.district = state.status = '';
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

export function loginFailure(error, stage) {
    const code = error?.code || '';
    const network = code === 'network' || code === 'timeout';
    if (stage === 'auth') {
        if (network) return 'LOGIN-01 · Não foi possível conectar ao serviço de login. Confira a internet, o navegador e tente novamente.';
        if (error?.status === 429) return 'LOGIN-02 · Muitas tentativas de acesso. Aguarde alguns minutos antes de tentar novamente.';
        if (code === 'email_not_confirmed') return 'LOGIN-03 · O e-mail da conta ainda precisa ser confirmado. Procure o responsável pelo sistema.';
        if (error?.status === 400 || error?.status === 401 || error?.status === 403) return 'LOGIN-04 · Não foi possível autenticar a conta. Confira e-mail, senha e situação da conta com o responsável.';
        return 'LOGIN-05 · O serviço de autenticação não respondeu como esperado. Tente novamente e informe este código ao responsável.';
    }
    if (network) return 'LOGIN-06 · A autenticação ocorreu, mas os dados iniciais não chegaram. Confira a conexão e tente novamente.';
    if (/conta sem perfil ativo/i.test(error?.message || '')) return 'LOGIN-07 · Conta sem perfil ativo ou autorizado. Solicite a revisão do cadastro ao administrador.';
    return 'LOGIN-08 · A autenticação ocorreu, mas o painel não pôde ser carregado. Informe este código ao responsável para verificar a configuração do banco e o perfil.';
}

export async function loginAndLoad(email, password) {
    clearSession();
    const start = performance.now(), calls = state.calls;
    let stage = 'auth';
    try {
        const {out} = await request('/auth/v1/token?grant_type=password', {method:'POST',auth:false,body:{email:String(email ?? '').trim(),password}});
        if (!out?.user?.id || !out?.access_token || !out?.refresh_token) throw Error('Sessão inválida.');
        acceptSession(out);
        stage = 'bootstrap';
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
        throw Error(loginFailure(e, stage));
    }
}
