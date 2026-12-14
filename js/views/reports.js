import { branding,logoSrc } from '../branding/service.js?v=7.0.1';
/** Relatórios e consulta de usuários. */
import { state } from '../core/state.js?v=7.0.1';
import { esc } from '../utils/formatters.js?v=7.0.1';
import { btn, empty, filterbar, heading, pager, panel, table, timeline } from './components.js?v=7.0.1';

export function report() {
    let s = state.summary;
    return `<div class="print-brand">${branding.logo?`<img alt="" src="${logoSrc()}">`:''}<div><strong>${esc(branding.system_name)}</strong><small>${esc(branding.company_name)}</small></div></div>` + heading('Relatórios', 'Registros pela data de criação; baixas e atividades pela data do evento. Usuário filtra o autor de cada ação.', btn('Imprimir página / PDF', 'print') + btn('↓ CSV dos resultados', 'csv', true)) + filterbar(true) + `<div class="cards">${[['Registros criados', s.total], ['Atendimentos pendentes', s.a_pending], ['Ocorrências no período', s.o_total], ['Baixas no período', s.closed], ['Tempo médio de conclusão', s.avg_hours == null ? '—' : Number(s.avg_hours).toFixed(1) + ' h']].map(([l, v]) => `<div class="metric"><span class="metrichead">${l}</span><strong>${v}</strong></div>`).join('')}</div>` + panel('Registros no período', table(state.data.records) + pager('records', state.data.records, state.more.records)) + panel('Baixas por usuário', `<div class="panelbody">${(s.by_actor || []).map(a => `<p>${esc(a.name)} · <strong>${a.total}</strong></p>`).join('') || empty()}</div>`) + panel('Histórico de atividades', `<div class="panelbody">${timeline(state.events)}</div>` + pager('events', state.events, state.more.events));
}

export function users() {
    return heading('Usuários', 'Contas autorizadas no Supabase. Gerenciamento no painel administrativo.') + panel('Contas cadastradas', `<div class="tablewrap"><table><thead><tr><th>Nome</th><th>Perfil</th><th>Situação</th></tr></thead><tbody>${state.data.people.map(p => `<tr><td class="person">${esc(p.name)}</td><td>${p.role}</td><td>${p.active ? 'Ativo' : 'Inativo'}</td></tr>`).join('')}</tbody></table></div>`);
}
