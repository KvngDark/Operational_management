/** Listagem e ficha de clientes. */
import { me, visibleClients } from '../core/permissions.js?v=6.3.1';
import { state } from '../core/state.js?v=6.3.1';
import { esc } from '../utils/formatters.js?v=6.3.1';
import { addressPanel, btn, control, empty, heading, pager, panel, table } from './components.js?v=6.3.1';

export function clientPage() {
    let c = visibleClients().find(c => c.id === state.detail);
    if (c)
        return btn('← Clientes', 'go:clientes') + heading(c.name, 'Ficha completa do cliente · ambiente de teste', (me().role === 'operacional' ? btn('Editar cadastro', 'edit:' + c.id) + btn('Remover cliente', 'archive-client:' + c.id) : '') + btn('＋ Atendimento', 'new:atendimento:' + c.id, true) + btn('＋ Ocorrência', 'new:ocorrencia:' + c.id)) + panel('Dados cadastrais', `<div class="panelbody formgrid">${[['Telefone', c.phone], ['Cidade / UF', c.city + ' / ' + c.state]].map(([k, v]) => `<div><div class="muted">${k}</div><strong>${esc(v)}</strong></div>`).join('')}</div>`) + panel('Endereço completo', addressPanel(c)) + panel('Histórico de registros', table(state.data.records) + pager('records', state.data.records, state.more.records));
    let cs = state.data.clients;
    return heading('Clientes', 'Cadastro e consulta de clientes autorizados.', me().role === 'operacional' ? btn('＋ Novo cliente', 'new:client', true) : '') + `<div class="filters">${control('query', 'Buscar cliente', state.query)}${btn('Buscar', 'search')}</div>` + panel('Clientes cadastrados', cs.length ? `<div class="tablewrap"><table><thead><tr><th>Nome</th><th>Telefone</th><th>Cidade / UF</th><th>Ação</th></tr></thead><tbody>${cs.map(c => `<tr><td class="person">${esc(c.name)}</td><td>${esc(c.phone)}</td><td>${esc(c.city)} / ${esc(c.state)}</td><td>${btn('Ver ficha ↗', 'client:' + c.id)}</td></tr>`).join('')}</tbody></table></div>` + pager('clients', cs, state.more.clients) : empty() + pager('clients', cs, state.more.clients));
}
