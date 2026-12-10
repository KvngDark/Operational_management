import test from 'node:test';
import assert from 'node:assert/strict';
import { state } from '../js/core/state.js';
import { isOps, allowedPage } from '../js/core/permissions.js';
import { esc } from '../js/utils/formatters.js';
import { recordParams, eventParams, dayStart, dayEnd, searchValue } from '../js/services/queries.js';
import { acceptSession, clearSession } from '../js/services/auth.js';
import { loadProfiles, paged, saveEvent } from '../js/services/data.js';
import { go } from '../js/core/navigation.js';
import { renderLogin } from '../js/views/layout.js';
import { registerActions } from '../js/core/actions.js';

const root = { innerHTML: '', listeners: {}, addEventListener(name, fn) { this.listeners[name] = fn; } };
globalThis.document = {
  querySelector: selector => selector === '#root' ? root : null,
  querySelectorAll: () => [],
  createElement: () => ({ remove() {} }),
  body: { append() {} }
};
const profiles = [
  { id: 'op', name: 'Operacional fictício', role: 'operacional', active: true },
  { id: 'sup', name: 'Supervisor fictício', role: 'supervisor', active: true }
];
const client = { id: 'c1', name: '[TESTE GO] Cliente fictício', phone: '0000', city: 'Itaguaí', state: 'RJ', assignments: [] };
const record = { id: 'r1', client_id: 'c1', supervisor_id: 'sup', created_by: 'op', kind: 'atendimento', status: 'pendente', created_at: '2026-01-01T12:00:00Z', description: 'Descrição fictícia', client };
const summary = { a_total: 1, a_pending: 1, a_progress: 0, a_done: 0, o_total: 0, o_pending: 0, clients: 1, closed: 0, total: 1 };
const calls = [];
let events = [];
// Não realiza nenhuma conexão externa: todas as respostas são fornecidas em memória.
globalThis.fetch = async (url, options) => {
  const u = new URL(url);
  calls.push({ path: u.pathname, query: u.searchParams, method: options.method, body: options.body });
  let data;
  if (u.pathname.endsWith('/profiles')) data = profiles;
  else if (u.pathname.endsWith('/go3_summary')) data = summary;
  else if (u.pathname.endsWith('/go4_address')) data = { street: 'Rua fictícia', number: '100' };
  else if (u.pathname.endsWith('/records')) data = u.searchParams.get('kind') === 'eq.ocorrencia' ? [] : [record];
  else if (u.pathname.endsWith('/clients')) data = [client];
  else if (u.pathname.endsWith('/record_events')) data = events;
  else if (u.pathname.endsWith('/add_record_event')) {
    const body = JSON.parse(options.body);
    events.push({ id: 'e1', record_id: 'r1', actor_id: 'op', actor_name: 'Operacional fictício', actor_role: 'operacional', event_type: body.p_action, body: body.p_body, created_at: record.created_at });
    data = {};
  } else throw Error('Endpoint inesperado: ' + u.pathname);
  return new Response(JSON.stringify(data), { status: 200 });
};
async function signIn(id) {
  clearSession();
  acceptSession({ user: { id }, access_token: 'mock', refresh_token: 'mock', expires_in: 3600 });
  await loadProfiles();
}

test('Tela de login e registro explícito dos cinco eventos', () => {
  clearSession();
  renderLogin();
  assert.match(root.innerHTML, /15 minutos de inatividade/);
  assert.match(root.innerHTML, /id="login"/);
  registerActions(root);
  assert.deepEqual(Object.keys(root.listeners).sort(), ['change', 'click', 'input', 'keydown', 'submit']);
});

test('Escape HTML, pesquisa e datas', () => {
  assert.equal(esc('<script>"&'), '&lt;script&gt;&quot;&amp;');
  assert.equal(searchValue('  Itaguaí*  '), 'Itaguaí');
  assert.equal(dayStart('2026-12-10'), '2026-12-10T03:00:00.000Z');
  assert.equal(dayEnd('2026-12-10'), '2026-12-11T03:00:00.000Z');
});

test('Filtros combinados chegam à consulta antes da paginação', () => {
  Object.assign(state, { city: 'Itaguaí', cityUF: 'rj', cityExact: false, status: 'aberto', supervisor: 'sup', query: '', from: '', to: '', type: '', actor: '' });
  const p = recordParams({ kind: 'atendimento' });
  assert.equal(p['client.city'], 'ilike.*Itaguaí*');
  assert.equal(p['client.state'], 'eq.RJ');
  assert.equal(p.status, 'in.(pendente,em_andamento)');
  assert.equal(p.supervisor_id, 'eq.sup');
  state.cityExact = true;
  assert.equal(recordParams()['client.city'], 'ilike.Itaguaí');
  state.cityUF = 'RJX';
  assert.throws(() => recordParams(), /UF/);
  Object.assign(state, { city: '', cityUF: '', cityExact: false, status: '', supervisor: '' });
});

test('Paginação mantém 25 itens e indica página seguinte', () => {
  const rows = Array.from({ length: 26 }, (_, id) => ({ id }));
  assert.equal(paged(rows, 'records', r => r).length, 25);
  assert.equal(state.more.records, true);
  assert.equal(paged(rows.slice(0, 25), 'records', r => r).length, 25);
  assert.equal(state.more.records, false);
});

test('Operacional: painel, lista, filtro, histórico, observação e ficha', async () => {
  await signIn('op');
  assert.equal(isOps(), true);
  assert.equal(allowedPage('clientes'), true);
  await go('dashboard');
  assert.match(root.innerHTML, /Visão geral da operação/);
  assert.match(root.innerHTML, /go:clientes/);
  await go('atendimento', '', '', { query:'', supervisor:'', from:'', to:'', status:'aberto', city:'Itaguaí', cityUF:'RJ', cityExact:true, offset:0 });
  assert.match(root.innerHTML, /Cliente fictício/);
  assert.ok(calls.some(c => c.query.get('client.city') === 'ilike.Itaguaí' && c.query.get('limit') === '26'));
  await go('atendimento', 'r1');
  assert.match(root.innerHTML, /Descrição fictícia/);
  assert.match(root.innerHTML, /Adicionar observação/);
  assert.match(root.innerHTML, /archive-record:r1/);
  await saveEvent('r1', 'observacao', 'Observação fictícia');
  assert.equal(state.data.records[0].events[0].body, 'Observação fictícia');
  await go('clientes', 'c1');
  assert.match(root.innerHTML, /Rua fictícia, 100/);
  assert.match(root.innerHTML, /archive-client:c1/);
  await go('relatorios');
  assert.match(root.innerHTML, /Relatórios/);
  await go('usuarios');
  assert.match(root.innerHTML, /Contas cadastradas/);
});

test('Supervisor: apenas painel/atendimentos, consulta de endereço e sem ações de escrita', async () => {
  await signIn('sup');
  assert.equal(isOps(), false);
  assert.equal(allowedPage('clientes'), false);
  assert.equal(allowedPage('relatorios'), false);
  await go('dashboard');
  assert.match(root.innerHTML, /Meus atendimentos/);
  assert.doesNotMatch(root.innerHTML, /go:clientes/);
  await assert.rejects(go('clientes'), /Sem permissão/);
  await go('atendimento', 'r1');
  assert.match(root.innerHTML, /Rua fictícia, 100/);
  assert.match(root.innerHTML, /Descrição fictícia/);
  assert.doesNotMatch(root.innerHTML, /Adicionar observação|archive-record:r1|close:r1/);
  assert.match(root.innerHTML, /nearby:c1/);
  clearSession();
  assert.equal(state.privateAddress, null);
  assert.equal(state.session, null);
  assert.equal(state.clientMap.size, 0);
});
