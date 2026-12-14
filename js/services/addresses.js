/** Consulta autorizada e estado temporário dos endereços. */
import { state } from '../core/state.js?v=6.3.4';
import { rpc } from './api.js?v=6.3.4';

export function hidePrivate() {
    state.privateAddress = null;
    state.addressError = '';
}

export function setPrivate(id, a) {
    hidePrivate();
    if (a && typeof a === 'object' && !Array.isArray(a))
        state.privateAddress = { ...a, id };
    else
        state.addressError = 'Endereço indisponível.';
}

export async function readPrivate(id, purpose = 'consulta') {
    return rpc('go4_address', { p_client: id, p_purpose: purpose });
}
