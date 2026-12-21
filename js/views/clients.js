/** Listagem e ficha de clientes. */
import { isOps, me, visibleClients } from '../core/permissions.js?v=7.0.2';
import { state } from '../core/state.js?v=7.0.2';
import { esc } from '../utils/formatters.js?v=7.0.2';
import { addressPanel, btn, control, empty, heading, pager, panel, table } from './components.js?v=7.0.2';

export function clientPage() {
    let c = visibleClients().find(c => c.id === state.detail);
    if (c)
        return (isOps() ? btn('← Clientes', 'go:clientes') : btn('← Meus atendimentos', 'go:atendimento')) + heading(c.name, 'Ficha completa do cliente · ambiente de teste', (me().role === 'operacional' ? btn('Editar cadastro', 'edit:' + c.id) + btn('Remover cliente', 'archive-client:' + c.id) : '') + (isOps() ? btn('＋ Atendimento', 'new:atendimento:' + c.id, true) + btn('＋ Ocorrência', 'new:ocorrencia:' + c.id) : '')) + panel('Dados cadastrais', `<div class="panelbody formgrid">${[['Telefone', c.phone], ['Cidade / Bairro', [c.city, c.district].filter(Boolean).join(' / ')]].map(([k, v]) => `<div><div class="muted">${k}</div><strong>${esc(v)}</strong></div>`).join('')}</div>`) + panel('Endereço completo', addressPanel(c)) + panel(isOps() ? 'Histórico de registros' : 'Meus atendimentos deste cliente', table(state.data.records) + pager('records', state.data.records, state.more.records));
    if (!isOps()) return heading('Ficha do cliente','Consulta restrita aos seus atendimentos.',btn('Voltar aos atendimentos','go:atendimento')) + empty();
    let cs = state.data.clients;
    return heading('Clientes', 'Cadastro e consulta de clientes autorizados.', me().role === 'operacional' ? btn('＋ Novo cliente', 'new:client', true) : '') + `<div class="filters">${control('query', 'Buscar cliente', state.query)}${btn('Buscar', 'search')}</div>` + panel('Clientes cadastrados', cs.length ? `<div class="tablewrap"><table><thead><tr><th>Nome</th><th>Telefone</th><th>Cidade / Bairro</th><th>Ação</th></tr></thead><tbody>${cs.map(c => `<tr><td class="person">${esc(c.name)}</td><td>${esc(c.phone)}</td><td>${esc([c.city,c.district].filter(Boolean).join(' / ') || '—')}</td><td>${btn('Ver ficha ↗', 'client:' + c.id)}</td></tr>`).join('')}</tbody></table></div>` + pager('clients', cs, state.more.clients) : empty() + pager('clients', cs, state.more.clients));
}
