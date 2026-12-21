/** Transporte HTTP e chamadas RPC autenticadas. */
import { PUBLIC_KEY, REQUEST_TIMEOUT_MS, SIZE, URL_DB } from '../config.js?v=7.0.2';
import { state } from '../core/state.js?v=7.0.2';
import { ensureToken } from './auth.js?v=7.0.2';

export async function request(path, { method = 'GET', body, headers = {}, auth = true } = {}) {
    const h = { apikey: PUBLIC_KEY, 'Content-Type': 'application/json', ...headers };
    if (auth && state.session)
        h.Authorization = 'Bearer ' + state.session.access_token;
    state.calls++;
    let res, text, controller = new AbortController(), timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
        res = await fetch(URL_DB + path, { method, headers: h, redirect: 'error', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
        text = await res.text();
    }
    catch (e) {
        throw Object.assign(Error(method === 'GET' ? 'Consulta indisponível. Verifique internet e tente atualizar.' : 'Resposta não confirmada. Atualize e confira antes de repetir a ação.'), { code: controller.signal.aborted ? 'timeout' : 'network' });
    }
    finally {
        clearTimeout(timer);
    }
    let out;
    try {
        out = JSON.parse(text);
    }
    catch {
        out = text;
    }
    if (!res.ok)
        throw Object.assign(Error(out?.message || out?.msg || out?.error_description || out?.error || ('HTTP ' + res.status)), { status: res.status, code: out?.code || out?.error_code });
    return { out, res };
}

export async function rpc(name, body) {
    await ensureToken();
    return (await request('/rest/v1/rpc/' + name, { method: 'POST', body })).out;
}

export async function getRows(table, params) {
    let { out } = await request('/rest/v1/' + table + '?' + new URLSearchParams(params));
    if (!Array.isArray(out))
        throw Error('Resposta inesperada de ' + table);
    return out;
}

export const pageRows = (table, params, offset = 0, size = SIZE) => getRows(table, { ...params, limit: size + 1, offset });
