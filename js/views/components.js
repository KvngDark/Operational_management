/** Componentes reutilizáveis de interface. */
import { SIZE } from '../config.js?v=7.0.3';
import { clientName, isOps, name } from '../core/permissions.js?v=7.0.3';
import { state } from '../core/state.js?v=7.0.3';
import { date, esc, kinds, eventLabel, statuses, scheduledDate } from '../utils/formatters.js?v=7.0.3';
import { icon } from './icons.js?v=7.0.3';

export const pill = s => `<span class="pill ${esc(s)}">${esc(statuses[s])}</span>`;

export const btn = (txt, act, primary = false) => `<button type="button" class="btn ${primary ? 'primary' : ''}" data-action="${esc(act)}">${esc(txt)}</button>`;

export const panel = (title, body, action = '') => `<section class="panel"><div class="panelhead"><h2>${esc(title)}</h2>${action}</div>${body}</section>`;

export const empty = () => '<div class="empty">Nenhum registro encontrado.</div>';

export const heading = (title, sub, actions = '') => `<div class="heading"><div><div class="eyebrow">Gestão Operacional</div><h1>${esc(title)}</h1><p class="subtitle">${esc(sub)}</p></div><div class="btns">${actions}</div></div>`;

export function cityLabel(id) {
    let c = state.clientMap.get(id);
    return [c?.city, c?.district].filter(Boolean).join(' / ') || '—';
}

export function table(rs, compact = false) {
    const showSchedule = !compact || rs.some(r => r.kind === 'atendimento');
    return rs.length ? `<div class="tablewrap"><table><thead><tr><th>Cliente</th>${compact ? '' : '<th>Tipo</th>'}<th>Cidade / Bairro</th><th>Supervisor</th><th>Status</th>${showSchedule ? '<th>Agendado para</th>' : ''}<th>Criado em</th><th>Ação</th></tr></thead><tbody>${rs.map(r => `<tr><td class="person">${esc(clientName(r.client))}</td>${compact ? '' : `<td>${kinds[r.kind]}</td>`}<td>${esc(cityLabel(r.client))}</td><td>${esc(name(r.supervisor))}</td><td>${pill(r.status)}</td>${showSchedule ? `<td>${esc(r.kind === 'atendimento' ? scheduledDate(r.scheduled) : '—')}</td>` : ''}<td class="muted">${date(r.created)}</td><td>${btn('Abrir ↗', 'record:' + r.id)}</td></tr>`).join('')}</tbody></table></div>` : empty();
}

export function pager(key, items, has) {
    let n = state.offsets[key] || 0;
    return `<div class="pager"><span class="muted">${items.length ? `Exibindo ${n + 1}–${n + items.length}` : 'Nenhum resultado nesta página'} · página ${Math.floor(n / SIZE) + 1}</span><div class="btns"><button type="button" class="btn" data-action="prev:${key}" ${n === 0 ? 'disabled' : ''}>← Anterior</button><button type="button" class="btn" data-action="next:${key}" ${has ? '' : 'disabled'}>Próxima →</button></div></div>`;
}

export function timeline(es) {
    return es.length ? `<ol class="timeline">${es.slice(0, 100).map(e => `<li class="event"><h3>${e.type === 'status' && e.actorRole === 'supervisor' && e.old === 'em_andamento' && e.next === 'pendente' ? 'Motivo da pendência' : esc(eventLabel(e.type, e.visitReport))}</h3><div class="muted">${esc(e.actorName || name(e.author))} · ${esc(e.actorRole || state.data.people.find(p => p.id === e.author)?.role)} · ${date(e.at)}</div><p>${esc(e.body)}</p>${e.old ? pill(e.old) + ' → ' + pill(e.next) : ''}</li>`).join('')}</ol>` : empty();
}

export function metric(l, v, i, c, action) {
    return `<button class="metric" data-action="${action}"><span class="metrichead">${l}<span class="metricicon ${c}">${icon(i)}</span></span><strong>${v}</strong><small>Consultar registros ↗</small></button>`;
}

export function field(l, html, wide = false) {
    return `<label class="field ${wide ? 'wide' : ''}">${esc(l)}${html}</label>`;
}

export function options(list, v) {
    return list.map(([id, n]) => `<option value="${esc(id)}" ${id === v ? 'selected' : ''}>${esc(n)}</option>`).join('');
}

export function control(id, l, val, opts) {
    return field(l, opts ? `<select id="${id}">${options(opts, val)}</select>` : `<input id="${id}" value="${esc(val)}" ${id === 'from' || id === 'to' ? 'type="date"' : id === 'city' ? 'placeholder="Ex.: Itaguaí" maxlength="120"' : id === 'district' ? 'placeholder="Nome do bairro" maxlength="120"' : 'placeholder="Nome ou telefone"'}>`);
}

export function filterbar(report = false) {
    return `<div class="filters">${report ? '' : control('query', 'Pesquisar', state.query) + control('city', state.cityExact ? 'Cidade do cliente (exata)' : 'Cidade do cliente', state.city) + control('district', 'Bairro (opcional)', state.district) + btn('Buscar', 'search')}${isOps() ? control('supervisor', 'Supervisor', state.supervisor, [['', 'Todos'], ...state.data.people.filter(p => p.role === 'supervisor').map(p => [p.id, p.name])]) : ''}${control('status', 'Status', state.status, [['', 'Todos'], ...(!report ? [['aberto', 'Em aberto (pendentes e em andamento)']] : []), ...Object.entries(statuses)])}${report ? control('type', 'Tipo', state.type, [['', 'Todos'], ...Object.entries(kinds)]) + control('actor', 'Usuário', state.actor, [['', 'Todos'], ...state.data.people.map(p => [p.id, p.name])]) : ''}${control('from', !report && state.page === 'atendimento' ? 'Agendado de' : report ? 'De' : 'Criado de', state.from)}${control('to', !report && state.page === 'atendimento' ? 'Agendado até' : report ? 'Até' : 'Criado até', state.to)}${btn('Limpar', 'clear')}</div>`;
}

export function addressPanel(c) {
    let a = state.privateAddress?.id === c.id ? state.privateAddress : null;
    return `<div class="panelbody private-address">${a ? `<div class="formgrid" style="margin:4px 0 12px">${[['E-mail', a.email], ['CEP', a.cep], ['Rua / número', [a.street, a.number].filter(Boolean).join(', ')], ['Complemento', a.complement], ['Bairro', a.district], ['Cidade', c.city]].map(([k, v]) => `<div><div class="muted">${k}</div><strong>${esc(v || 'Não informado')}</strong></div>`).join('')}</div><p class="muted">Conexão HTTPS · consulta autorizada e registrada.</p>` : `<p class="muted" role="status">${esc(state.addressError || 'Endereço indisponível. Atualize a ficha para tentar novamente.')}</p>`}</div>`;
}
