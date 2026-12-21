/** Sessão, renovação de token, MFA e encerramento por inatividade. */
import { IDLE_MS } from '../config.js?v=7.0.2';
import { state } from '../core/state.js?v=7.0.2';
import { hidePrivate } from './addresses.js?v=7.0.2';
import { request } from './api.js?v=7.0.2';
import { render, renderLogin } from '../views/layout.js?v=7.0.2';

export function acceptSession(out) {
    state.session = { ...out, expires_at: out.expires_at || Math.floor(Date.now() / 1000) + (out.expires_in || 3600) };
}

export async function ensureToken() {
    if (!state.session)
        throw Error('Entre novamente.');
    if (state.session.expires_at * 1000 < Date.now() + 60000) {
        if (!state.refreshPromise)
            state.refreshPromise = (async () => {
                try {
                    let { out } = await request('/auth/v1/token?grant_type=refresh_token', { method: 'POST', auth: false, body: { refresh_token: state.session.refresh_token } });
                    acceptSession(out);
                }
                catch (e) {
                    clearSession();
                    throw Error('Sessão expirada. Entre novamente.');
                }
                finally {
                    state.refreshPromise = null;
                }
            })();
        await state.refreshPromise;
    }
}

export async function mfa() {
    await ensureToken();
    let { out: u } = await request('/auth/v1/user');
    let factor = (u.factors || []).find(f => f.factor_type === 'totp' && f.status === 'verified');
    if (!factor) {
        if (!confirm('Cadastrar autenticação em dois fatores com aplicativo autenticador?'))
            return;
        let { out: f } = await request('/auth/v1/factors', { method: 'POST', body: { factor_type: 'totp', friendly_name: 'Gestao Operacional ' + Date.now() } });
        factor = f;
        alert('No seu aplicativo autenticador, adicione uma conta TOTP com esta chave manual (não compartilhe): ' + f.totp.secret);
    }
    let { out: challenge } = await request('/auth/v1/factors/' + encodeURIComponent(factor.id) + '/challenge', { method: 'POST', body: {} });
    let code = prompt('Digite os 6 dígitos do aplicativo autenticador.');
    if (code === null)
        return;
    if (!/^\d{6}$/.test(code.trim()))
        throw Error('Código MFA inválido.');
    let { out } = await request('/auth/v1/factors/' + encodeURIComponent(factor.id) + '/verify', { method: 'POST', body: { challenge_id: challenge.id, code: code.trim() } });
    acceptSession({ ...out, user: out.user || u });
    state.summaryCache = null;
    state.note = 'Autenticação em dois fatores confirmada nesta sessão.';
    render();
}

export function resetIdle() {
    clearTimeout(state.idleTimer);
    if (state.user)
        state.idleTimer = setTimeout(() => {
            if (state.busy) {
                resetIdle();
                return;
            }
            clearSession();
            state.loginMessage = 'Sessão encerrada por inatividade.';
            renderLogin();
        }, IDLE_MS);
}

export function clearSession() {
    hidePrivate();
    state.summaryCache = null;
    clearTimeout(state.idleTimer);
    state.session = null;
    state.user = '';
    state.data = { people: [], clients: [], records: [] };
    state.clientMap.clear();
    state.modal = null;
    state.bench = '';
    state.loginTiming = '';
    state.note = '';
    state.page = 'dashboard';
    state.detail = '';
    state.city = state.district = '';
    state.cityExact = false;
    state.recordReturn = null;
    state.admin = null;
    state.adminReturn = null;
    state.summary = {};
    state.events = [];
    state.offsets = { clients: 0, records: 0, events: 0 };
    state.more = {};
}
