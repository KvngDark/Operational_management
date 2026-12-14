/** Gráficos nativos, responsivos, sem CDN ou bibliotecas externas. */
import { esc } from '../utils/formatters.js?v=6.3.4';

const numeric = value => Math.max(0, Number.isFinite(Number(value)) ? Number(value) : 0);
const fmt = value => numeric(value).toLocaleString('pt-BR');
const statuses = [
    { key: 'done', label: 'Concluídos', filter: 'concluido', color: 'green' },
    { key: 'progress', label: 'Em andamento', filter: 'em_andamento', color: 'blue' },
    { key: 'pending', label: 'Pendentes', filter: 'pendente', color: 'amber' },
];
export function statusDistribution(summary = {}) {
    const parts = statuses.map(s => ({ ...s, count: numeric(summary[s.key]) }));
    const total = parts.reduce((sum,p) => sum + p.count, 0);
    const done = total ? parts[0].count / total * 100 : 0;
    const progressEnd = total ? (parts[0].count + parts[1].count) / total * 100 : 0;
    return { parts, total, done, progressEnd };
}
export function statusCharts(summary, selected = '') {
    const { parts, total, done, progressEnd } = statusDistribution(summary);
    const pct = Math.round(done);
    const color = total ? `conic-gradient(var(--chart-green) 0% ${done}%, var(--chart-blue) ${done}% ${progressEnd}%, var(--chart-amber) ${progressEnd}% 100%)` : 'var(--chart-track)';
    return `<div class="admin-chart-grid"><section class="panel admin-chart"><div class="panelhead"><div><h2>Situação dos atendimentos</h2><p class="muted">Distribuição de todos os chamados ativos no recorte.</p></div></div><div class="admin-donut-layout"><div class="admin-donut" style="background:${color}" role="img" aria-label="${pct}% concluídos, ${fmt(total)} atendimentos"><div><strong>${pct}%</strong><span>concluídos</span></div></div><div class="admin-chart-legend"><div class="chart-total"><span>Total de atendimentos</span><strong>${fmt(total)}</strong></div>${parts.map(p => `<button type="button" class="chart-legend-row ${selected === p.filter ? 'selected' : ''}" data-action="admin-status:${p.filter}" aria-pressed="${selected === p.filter}"><span class="chart-dot ${p.color}"></span><span>${p.label}</span><strong>${fmt(p.count)}</strong></button>`).join('')}${!total ? '<p class="muted">Nenhum atendimento registrado.</p>' : ''}</div></div></section><section class="panel admin-chart"><div class="panelhead"><div><h2>Volume por status</h2><p class="muted">Clique em uma barra para filtrar os atendimentos.</p></div></div><div class="admin-bars">${parts.map(p => `<button type="button" class="admin-bar-row ${selected === p.filter ? 'selected' : ''}" data-action="admin-status:${p.filter}" aria-pressed="${selected === p.filter}"><span>${p.label}<strong>${fmt(p.count)}</strong></span><span class="chart-track"><span class="chart-fill ${p.color}" style="width:${total ? p.count / total * 100 : 0}%"></span></span></button>`).join('')}<button type="button" class="btn" data-action="admin-status:todos">Mostrar todos</button></div></section></div>`;
}
export function activityChart(summary, employee) {
    const rows = [...(employee ? [['Atribuídos ao funcionário',summary.assigned],['Criados pelo funcionário',summary.created]] : []), ['Baixas registradas'+(employee?' pelo funcionário':''),summary.closed_by],['Observações e motivos'+(employee?' do funcionário':''),summary.notes_by]];
    const max = Math.max(1,...rows.map(r => numeric(r[1])));
    return `<section class="panel admin-chart activity-chart"><div class="panelhead"><div><h2>Atividades registradas</h2><p class="muted">Contagens independentes; um chamado pode aparecer em mais de uma categoria.</p></div></div><div class="activity-grid">${rows.map(([label,value]) => `<div class="activity-item"><span>${esc(label)}</span><strong>${fmt(value)}</strong><div class="chart-track"><div class="chart-fill blue" style="width:${numeric(value)/max*100}%"></div></div></div>`).join('')}</div></section>`;
}
