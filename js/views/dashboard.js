import { hasPermission } from '../core/access.js?v=6.4.0';
/** Painéis operacional e supervisor. */
import { isOps, me, name } from '../core/permissions.js?v=6.4.0';
import { state } from '../core/state.js?v=6.4.0';
import { esc } from '../utils/formatters.js?v=6.4.0';
import { btn, empty, heading, metric, panel, table, timeline } from './components.js?v=6.4.0';

export function supervisorDashboard() {
    let s = state.summary;
    return heading('Meus atendimentos', 'Consulte seus atendimentos. Se um serviço em andamento precisar voltar para pendente, registre o motivo.') + dashboardIntro(s) + `<div class="cards">${metric('Pendentes', s.a_pending, '◷', 'amber', 'filter:atendimento:pendente')}${metric('Em andamento', s.a_progress, '↻', 'blue', 'filter:atendimento:em_andamento')}${metric('Concluídos', s.a_done, '✓', 'green', 'filter:atendimento:concluido')}${metric('Total de atendimentos', s.a_total, '▤', '', 'go:atendimento')}</div>${panel('Meus atendimentos recentes', table(state.data.records, true), btn('Ver todos', 'go:atendimento'))}`;
}

export function dashboardIntro(s) {
    let done = s.a_done || 0, total = s.a_total || 0, pct = total ? Math.round(done / total * 100) : 0;
    return `<section class="dashboard-intro"><div><span class="intro-kicker">${me().role === 'operacional' ? 'Painel operacional' : 'Painel do supervisor'}</span><h2>Olá, ${esc(me().name.split(' ')[0])}.</h2><p>Organize prioridades e acompanhe a evolução da operação.</p></div><div class="intro-stat"><span>Atendimentos concluídos</span><strong>${pct}%</strong><div class="intro-track"><div class="intro-fill" style="width:${pct}%"></div></div><span class="intro-caption">${done} de ${total} atendimentos</span></div></section>`;
}

export function dashboard() {
    if (!isOps())
        return supervisorDashboard();
    let s = state.summary;
    return heading('Visão geral da operação', 'Indicadores calculados no banco de dados.', (hasPermission('occurrence_create')?btn('＋ Ocorrência', 'new:ocorrencia'):'') + (hasPermission('appointment_create')?btn('＋ Atendimento', 'new:atendimento', true):'')) + dashboardIntro(s) + `<div class="sectionline"><h2>Indicadores da operação</h2><span>Dados autorizados · consulta resumida</span></div><div class="cards">${metric('Clientes cadastrados', s.clients, '♙', '', 'go:clientes')}${metric('Atendimentos pendentes', s.a_pending, '◷', 'amber', 'filter:atendimento:pendente')}${metric('Em andamento', s.a_progress, '↻', 'blue', 'filter:atendimento:em_andamento')}${metric('Atendimentos concluídos', s.a_done, '✓', 'green', 'filter:atendimento:concluido')}${metric('Ocorrências registradas', s.o_total, '⚑', 'blue', 'go:ocorrencia')}${metric('Ocorrências pendentes', s.o_pending, '!', 'amber', 'filter:ocorrencia:pendente')}${metric('Baixas realizadas', s.closed, '✓', 'green', 'go:relatorios')}${metric('Total de registros', s.total, '▤', '', 'go:relatorios')}</div><div class="split">${panel('Últimos atendimentos', table(state.data.records.filter(r => r.kind === 'atendimento'), true), btn('Ver todos', 'go:atendimento'))}${panel('Atividades recentes', `<div class="panelbody">${timeline(state.events)}</div>`)}</div><div class="split">${panel('Últimas ocorrências', table(state.data.records.filter(r => r.kind === 'ocorrencia'), true), btn('Ver todas', 'go:ocorrencia'))}${panel('Registros por supervisor', `<div class="panelbody">${(s.by_supervisor || []).map(p => `<div class="barrow"><div class="barlabel"><span>${esc(name(p.id))}</span><strong>${p.total}</strong></div><div class="bartrack"><div class="barfill" style="width:${s.total ? p.total / s.total * 100 : 0}%"></div></div></div>`).join('') || empty()}</div>`)}</div>`;
}
