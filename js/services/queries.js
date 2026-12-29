/** Seletores PostgREST, filtros e intervalos de datas. */
import { state } from '../core/state.js?v=7.0.3';

export const recordSelect = 'id,client_id,supervisor_id,created_by,kind,status,created_at,scheduled_at,client:clients!inner(id,name,phone,city,district)';

export const clientSelect = 'id,name,phone,city,district,assignments:client_assignments(supervisor_id)';

export const eventSelect = 'id,record_id,actor_id,actor_name,actor_role,event_type,body,old_status,new_status,created_at,is_visit_report';

export function searchValue(q) {
    return q.trim().replace(/[%,_*()"\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
}

export function addSearch(params, q, prefix = '') {
    q = searchValue(q);
    if (q)
        params[prefix + 'or'] = '(name.ilike.*' + q + '*,phone.ilike.*' + q + '*)';
    return params;
}

export function dayStart(d) {
    return d ? new Date(d + 'T00:00:00-03:00').toISOString() : null;
}

export function dayEnd(d) {
    return d ? new Date(new Date(d + 'T00:00:00-03:00').getTime() + 86400000).toISOString() : null;
}

export function applyDates(p, key) {
    let f = dayStart(state.from), t = dayEnd(state.to);
    if (f && t)
        p.and = `(${key}.gte.${f},${key}.lt.${t})`;
    else if (f)
        p[key] = 'gte.' + f;
    else if (t)
        p[key] = 'lt.' + t;
    return p;
}

export function recordParams({ kind = '', client = '', filters = true, full = false } = {}) {
    let p = { select: recordSelect + (full ? ',description' : ''), order: 'created_at.desc,id.desc' };
    if (kind)
        p.kind = 'eq.' + kind;
    if (filters && kind === 'atendimento') p.order = 'scheduled_at.asc.nullslast,created_at.desc,id.desc';
    if (client)
        p.client_id = 'eq.' + client;
    if (filters) {
        if (!kind && state.type)
            p.kind = 'eq.' + state.type;
        if (state.status)
            p.status = state.status === 'aberto' ? 'in.(pendente,em_andamento)' : 'eq.' + state.status;
        if (state.supervisor)
            p.supervisor_id = 'eq.' + state.supervisor;
        if (state.actor)
            p.created_by = 'eq.' + state.actor;
        applyDates(p, kind === 'atendimento' ? 'scheduled_at' : 'created_at');
        addSearch(p, state.query, 'client.');
        let c = searchValue(state.city);
        if (c)
            p['client.city'] = state.cityExact ? 'ilike.' + c : 'ilike.*' + c + '*';
        const district = searchValue(state.district);
        if (district)
            p['client.district'] = 'ilike.*' + district + '*';
    }
    return p;
}

export function eventParams(recordId = '') {
    let p = { select: eventSelect, order: recordId ? 'created_at.asc,id.asc' : 'created_at.desc,id.desc' };
    if (recordId)
        p.record_id = 'eq.' + recordId;
    else if (state.page === 'relatorios') {
        p.select += ',record:records!inner(kind,status,supervisor_id)';
        if (state.type)
            p['record.kind'] = 'eq.' + state.type;
        if (state.status)
            p['record.status'] = 'eq.' + state.status;
        if (state.supervisor)
            p['record.supervisor_id'] = 'eq.' + state.supervisor;
        if (state.actor)
            p.actor_id = 'eq.' + state.actor;
        applyDates(p, 'created_at');
    }
    return p;
}
