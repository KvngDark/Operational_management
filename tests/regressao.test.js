import test from 'node:test';
import assert from 'node:assert/strict';
import { state } from '../js/core/state.js?v=7.0.3';
import { isOps, allowedPage, canExecuteRecord, canChangeRecordStatus, canReturnPending, canScheduleRecord } from '../js/core/permissions.js?v=7.0.3';
import { esc, scheduledDate, scheduleFields, localSchedule } from '../js/utils/formatters.js?v=7.0.3';
import { recordParams, eventParams, dayStart, dayEnd, searchValue } from '../js/services/queries.js?v=7.0.3';
import { acceptSession, clearSession } from '../js/services/auth.js?v=7.0.3';
import { loadProfiles, paged, saveEvent, returnPending, rescheduleRecord } from '../js/services/data.js?v=7.0.3';
import { go } from '../js/core/navigation.js?v=7.0.3';
import { renderLogin } from '../js/views/layout.js?v=7.0.3';
import { registerActions } from '../js/core/actions.js?v=7.0.3';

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
const client = { id: 'c1', name: '[TESTE GO] Cliente fictício', phone: '0000', city: 'Itaguaí', district: 'Centro', assignments: [] };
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
  else if (u.pathname.endsWith('/go634_visit_reports')) {
    assert.equal(state.user, 'sup');
    assert.deepEqual(JSON.parse(options.body), {p_record:'r1'});
    data = [{id:'prior', actor_name:'Outro supervisor', created_at:record.created_at, body:'Levar adaptador <teste>'}];
  }
  else if (u.pathname.endsWith('/go4_address')) data = { street: 'Rua fictícia', number: '100', email:'cliente@example.com' };
  else if (u.pathname.endsWith('/records')) data = u.searchParams.get('kind') === 'eq.ocorrencia' ? [] : [record];
  else if (u.pathname.endsWith('/clients')) data = [client];
  else if (u.pathname.endsWith('/record_events')) data = events;
  else if (u.pathname.endsWith('/go703_create_record')) {
    const body = JSON.parse(options.body);
    assert.equal(state.user, 'op');
    record.kind = body.p_kind;
    record.scheduled_at = body.p_scheduled_local ? new Date(body.p_scheduled_local + '-03:00').toISOString() : null;
    data = record.id;
  } else if (u.pathname.endsWith('/go703_reschedule')) {
    const body = JSON.parse(options.body);
    assert.equal(state.user,'op');
    record.scheduled_at = new Date(body.p_scheduled_local + '-03:00').toISOString();
    events.push({id:'schedule',record_id:record.id,actor_id:'op',actor_name:'Operacional fictício',actor_role:'operacional',event_type:'observacao',body:'Agendamento alterado',created_at:record.created_at});
    data = null;
  }
  else if (u.pathname.endsWith('/go51_return_pending')) {
    const body = JSON.parse(options.body);
    assert.equal(body.p_record, 'r1');
    assert.equal(record.status, 'em_andamento');
    record.status = 'pendente';
    events.unshift({ id: 'e2', record_id: 'r1', actor_id: 'sup', actor_name: 'Supervisor fictício', actor_role: 'supervisor', event_type: 'status', body: body.p_reason, old_status: 'em_andamento', new_status: 'pendente', created_at: record.created_at });
    data = null;
  } else if (u.pathname.endsWith('/add_record_event')) {
    const body = JSON.parse(options.body);
    const actor = profiles.find(p => p.id === state.user);
    const old = record.status;
    if (body.p_action === 'status') record.status = body.p_status;
    if (body.p_action === 'baixa') record.status = 'concluido';
    events.unshift({ id: 'e' + (events.length + 1), record_id: 'r1', actor_id: actor.id, actor_name: actor.name, actor_role: actor.role, event_type: body.p_action, body: body.p_action==='baixa' && record.kind==='atendimento' && !body.p_body ? 'Atendimento concluído sem relato.' : body.p_body, is_visit_report: body.p_action==='baixa' && record.kind==='atendimento' && !!body.p_body, old_status: body.p_action === 'observacao' ? null : old, new_status: body.p_action === 'observacao' ? null : record.status, created_at: record.created_at });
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
  Object.assign(state, { city: 'Itaguaí', district: 'Centro', cityExact: false, status: 'aberto', supervisor: 'sup', query: '', from: '', to: '', type: '', actor: '' });
  const p = recordParams({ kind: 'atendimento' });
  assert.equal(p['client.city'], 'ilike.*Itaguaí*');
  assert.equal(p['client.district'], 'ilike.*Centro*');
  assert.equal(p.status, 'in.(pendente,em_andamento)');
  assert.equal(p.supervisor_id, 'eq.sup');
  state.cityExact = true;
  assert.equal(recordParams()['client.city'], 'ilike.Itaguaí');
  state.district = '  Parque* Verde  ';
  assert.equal(recordParams()['client.district'], 'ilike.*Parque Verde*');
  assert.equal(recordParams()['client.state'], undefined);
  Object.assign(state, { city: '', district: '', cityExact: false, status: '', supervisor: '' });
});

test('Paginação mantém 25 itens e indica página seguinte', () => {
  const rows = Array.from({ length: 26 }, (_, id) => ({ id }));
  assert.equal(paged(rows, 'records', r => r).length, 25);
  assert.equal(state.more.records, true);
  assert.equal(paged(rows.slice(0, 25), 'records', r => r).length, 25);
  assert.equal(state.more.records, false);
});

test('Operacional: painel, lista, filtro, histórico somente leitura e ficha', async () => {
  await signIn('op');
  assert.equal(isOps(), true);
  assert.equal(allowedPage('clientes'), true);
  await go('dashboard');
  assert.match(root.innerHTML, /Visão geral da operação/);
  assert.match(root.innerHTML, /id="personal-theme"/);
  assert.match(root.innerHTML, /go:clientes/);
  await go('atendimento', '', '', { query:'', supervisor:'', from:'', to:'', status:'aberto', city:'Itaguaí', district:'Centro', cityExact:true, offset:0 });
  assert.match(root.innerHTML, /Cliente fictício/);
  assert.match(root.innerHTML, /Itaguaí \/ Centro/);
  assert.doesNotMatch(root.innerHTML, /Cidade \/ UF/);
  assert.ok(calls.some(c => c.query.get('client.city') === 'ilike.Itaguaí' && c.query.get('limit') === '26'));
  await go('atendimento', 'r1');
  assert.match(root.innerHTML, /Descrição fictícia/);
  assert.doesNotMatch(root.innerHTML, /Adicionar observação|close:r1|data-action="status:r1"/);
  assert.match(root.innerHTML, /archive-record:r1/);
  await assert.rejects(saveEvent('r1', 'observacao', 'Observação fictícia'), /Sem permissão/);
  await go('clientes', 'c1');
  assert.match(root.innerHTML, /Rua fictícia, 100/);
  assert.match(root.innerHTML, /archive-client:c1/);
  await go('relatorios');
  assert.match(root.innerHTML, /Relatórios/);
  await go('usuarios');
  assert.match(root.innerHTML, /Contas cadastradas/);
});

test('Supervisor: apenas painel/atendimentos, consulta de endereço e ações de execução em registro pendente', async () => {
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
  assert.match(root.innerHTML, /Adicionar observação/);
  assert.match(root.innerHTML, /close:r1/);
  assert.match(root.innerHTML, /status:r1/);
  assert.doesNotMatch(root.innerHTML, /archive-record:r1/);
  assert.match(root.innerHTML, /nearby:c1/);
  assert.doesNotMatch(root.innerHTML, /return-pending:r1/);
  clearSession();
  assert.equal(state.privateAddress, null);
  assert.equal(state.session, null);
  assert.equal(state.clientMap.size, 0);
});


test('Permissão da pendência: somente supervisor ativo, atendimento próprio em andamento', async () => {
  await signIn('sup');
  const own = { id: 'r1', supervisor: 'sup', status: 'em_andamento', kind: 'atendimento' };
  assert.equal(canReturnPending(own), true);
  for (const change of [{supervisor:'outro'}, {status:'pendente'}, {status:'concluido'}, {kind:'ocorrencia'}]) {
    assert.equal(canReturnPending({...own, ...change}), false);
  }
  state.data.people.find(p => p.id === 'sup').active = false;
  assert.equal(canReturnPending(own), false);
  state.data.people.find(p => p.id === 'sup').active = true;
  await signIn('op');
  assert.equal(canReturnPending(own), false);
  clearSession();
});

test('Supervisor: modal de pendência, motivo obrigatório, RPC específica, histórico e prevenção de repetição', async () => {
  record.status = 'em_andamento';
  await signIn('sup');
  await go('atendimento', 'r1');
  assert.match(root.innerHTML, /return-pending:r1/);
  assert.match(root.innerHTML, /Adicionar observação/);
  assert.match(root.innerHTML, /close:r1/);
  assert.doesNotMatch(root.innerHTML, /archive-record:r1|data-action="status:r1"/);
  const click = action => root.listeners.click({target:{closest:()=>({dataset:{action}})}});
  const settled = async () => { while (state.busy) await new Promise(resolve => setImmediate(resolve)); };
  click('return-pending:r1');
  await settled();
  assert.match(root.innerHTML, /Motivo da pendência/);
  assert.match(root.innerHTML, /maxlength="2000"/);
  click('cancel');
  assert.equal(state.modal, null);
  click('return-pending:r1');
  await settled();
  const countRpc = () => calls.filter(c => c.path.endsWith('/go51_return_pending')).length;
  const before = countRpc();
  const realFormData = globalThis.FormData;
  globalThis.FormData = class { constructor(target) { return Object.entries(target.fields); } };
  try {
    const submit = reason => root.listeners.submit({preventDefault(){},target:{getAttribute:()=> 'dialog-form', fields:{reason}}});
    submit('   ');
    await settled();
    assert.equal(countRpc(), before);
    assert.match(root.innerHTML, /Informe o motivo da pendência/);
    await assert.rejects(returnPending('r1', 'x'.repeat(2001)), /motivo da pendência/);
    state.data.records[0].supervisor = 'outro';
    await assert.rejects(returnPending('r1', 'Cliente ausente'), /Sem permissão/);
    state.data.records[0].supervisor = 'sup';
    assert.equal(countRpc(), before);
    submit('  Cliente ausente <teste>  ');
    await settled();
    assert.equal(countRpc(), before+1);
    assert.equal(state.modal, null);
    assert.equal(state.data.records[0].status, 'pendente');
    assert.equal(state.data.records[0].description, 'Descrição fictícia');
    assert.match(root.innerHTML, /Cliente ausente &lt;teste&gt;/);
    assert.match(root.innerHTML, /Motivo da pendência/);
    assert.doesNotMatch(root.innerHTML, /return-pending:r1/);
    await assert.rejects(returnPending('r1', 'Duplicação'), /Sem permissão/);
    assert.equal(countRpc(), before+1);
    await signIn('op');
    await go('atendimento', 'r1');
    assert.match(root.innerHTML, /Cliente ausente &lt;teste&gt;/);
    assert.match(root.innerHTML, /Supervisor fictício/);
  } finally { globalThis.FormData = realFormData; clearSession(); }
});

test('Supervisor abre ficha vinculada pelo atendimento, com contatos e sem escrita ou carteira global',async()=>{
  await signIn('sup'); await go('atendimento','r1'); registerActions(root);
  assert.match(root.innerHTML,/data-action="client:c1"/);
  root.listeners.click({target:{closest:()=>({dataset:{action:'client:c1'},disabled:false})}});
  while(state.busy) await new Promise(resolve=>setImmediate(resolve));
  assert.equal(state.page,'cliente-ficha'); assert.match(root.innerHTML,/Meus atendimentos deste cliente/);
  assert.match(root.innerHTML,/cliente@example.com/); assert.match(root.innerHTML,/Telefone/);
  assert.doesNotMatch(root.innerHTML,/data-action="new:|archive-client:|data-action="edit:/);
  assert.ok(calls.some(c=>c.query.get('client_id')==='eq.c1' && c.query.get('supervisor_id')==='eq.sup'));
  await assert.rejects(go('clientes'),/Sem permissão/);
  clearSession();
});


test('Execução: transferência por tipo, perfil ativo e supervisor responsável', async () => {
  await signIn('sup');
  const own = {id:'r1',supervisor:'sup',kind:'atendimento',status:'pendente'};
  assert.equal(canExecuteRecord(own),true);
  assert.equal(canChangeRecordStatus(own),true);
  assert.equal(canExecuteRecord({...own,supervisor:'outro'}),false);
  assert.equal(canExecuteRecord({...own,kind:'ocorrencia'}),false);
  assert.equal(canExecuteRecord({...own,archived_at:'2026-01-01'}),false);
  assert.equal(canChangeRecordStatus({...own,status:'concluido'}),false);
  await signIn('op');
  assert.equal(canExecuteRecord(own),false);
  assert.equal(canExecuteRecord({...own,kind:'ocorrencia'}),true);
  clearSession();
});

test('Supervisor publica observação, inicia e conclui atendimento pela interface', async () => {
  record.status = 'pendente'; events=[];
  await signIn('sup'); await go('atendimento','r1'); registerActions(root);
  const click = action => root.listeners.click({target:{closest:()=>({dataset:{action}})}});
  const settled = async () => { while (state.busy) await new Promise(resolve=>setImmediate(resolve)); };
  const oldFormData = globalThis.FormData;
  globalThis.FormData = class { constructor(target) {return Object.entries(target.fields);} };
  const submit = (id,fields) => root.listeners.submit({preventDefault(){},target:{getAttribute:()=>id,fields}});
  try {
    submit('observation',{id:'r1',body:'Material faltando <teste>'}); await settled();
    assert.match(root.innerHTML,/Material faltando &lt;teste&gt;/);
    click('status:r1'); await settled();
    assert.equal(record.status,'em_andamento');
    assert.match(root.innerHTML,/return-pending:r1/);
    click('close:r1'); await settled();
    assert.match(root.innerHTML,/Relato do atendimento \(opcional\)/);
    assert.doesNotMatch(root.innerHTML,/<textarea name="reason" required/);
    assert.match(root.innerHTML,/Relatos de visitas anteriores/);
    assert.match(root.innerHTML,/Levar adaptador &lt;teste&gt;/);
    await assert.rejects(saveEvent('r1','baixa','x'.repeat(12001)),/Relato de até/);
    submit('dialog-form',{reason:'Serviço realizado'}); await settled();
    assert.equal(record.status,'concluido');
    assert.match(root.innerHTML,/Serviço realizado/);
    assert.match(root.innerHTML,/Atendimento concluído · Relato do atendimento/);
    assert.doesNotMatch(root.innerHTML,/data-action="close:r1"/);
    await assert.rejects(saveEvent('r1','baixa','Duplicada'),/Transição inválida/);
    await signIn('op'); await go('atendimento','r1');
    assert.match(root.innerHTML,/Serviço realizado/);
    assert.match(root.innerHTML,/Supervisor fictício/);
    await assert.rejects(saveEvent('r1','observacao','Sem autorização'),/Sem permissão/);
  } finally {globalThis.FormData=oldFormData;clearSession();record.status='pendente';}
});


test('Supervisor pode concluir sem relato e a baixa permanece auditada; ocorrência exige texto', async () => {
  record.status = 'em_andamento'; events=[];
  await signIn('sup'); await go('atendimento','r1'); registerActions(root);
  const oldFormData = globalThis.FormData;
  globalThis.FormData = class { constructor(target) {return Object.entries(target.fields);} };
  const settled = async () => { while (state.busy) await new Promise(resolve=>setImmediate(resolve)); };
  try {
    root.listeners.click({target:{closest:()=>({dataset:{action:'close:r1'}})}}); await settled();
    assert.match(root.innerHTML,/Relato do atendimento \(opcional\)/);
    assert.doesNotMatch(root.innerHTML,/<textarea name="reason" required/);
    root.listeners.submit({preventDefault(){},target:{getAttribute:()=> 'dialog-form',fields:{reason:'   '}}}); await settled();
    assert.equal(record.status,'concluido');
    assert.equal(events[0].is_visit_report,false);
    assert.match(root.innerHTML,/Atendimento concluído sem relato/);
    assert.match(root.innerHTML,/Supervisor fictício/);
    assert.match(root.innerHTML,/Descrição fictícia/);
    assert.equal(JSON.parse(calls.findLast(c=>c.path.endsWith('/add_record_event')).body).p_body,'');
    await signIn('op'); await go('atendimento','r1');
    assert.doesNotMatch(root.innerHTML,/Levar adaptador/);
    assert.match(root.innerHTML,/Atendimento concluído sem relato/);
    state.data.records[0].kind='ocorrencia'; state.data.records[0].status='em_andamento';
    await assert.rejects(saveEvent('r1','baixa',''),/texto obrigatório/);
  } finally {globalThis.FormData=oldFormData;clearSession();record.status='pendente';}
});

test('Cadastro e edição: cidade/bairro obrigatórios, UF interna somente no cadastro novo', async () => {
  await signIn('op'); await go('clientes'); registerActions(root);
  const originalFormData=globalThis.FormData;
  globalThis.FormData=class {constructor(target){return Object.entries(target.fields);}};
  const settled=async()=>{while(state.busy) await new Promise(resolve=>setImmediate(resolve));};
  const click=action=>root.listeners.click({target:{closest:()=>({dataset:{action},disabled:false})}});
  const submit=fields=>root.listeners.submit({preventDefault(){},target:{getAttribute:()=> 'dialog-form',fields}});
  const fields={name:'Cliente fictício',phone:'0000',email:'',cep:'00000-000',street:'Rua fictícia',number:'1',complement:'',city:'Itaguaí',district:'Centro'};
  try {
    click('new:client'); await settled();
    assert.match(root.innerHTML,/Cidade \*/);
    assert.match(root.innerHTML,/Bairro \*/);
    assert.doesNotMatch(root.innerHTML,/name="state"/);
    submit({...fields,district:'  '}); await settled();
    assert.match(root.innerHTML,/Informe a cidade e o bairro/);
    submit(fields); await settled();
    let body=JSON.parse(calls.findLast(c=>c.path.endsWith('/clients')&&c.method==='POST').body);
    assert.equal(body.city,'Itaguaí');assert.equal(body.district,'Centro');assert.equal(body.state,'RJ');
    click('edit:c1'); await settled();
    assert.doesNotMatch(root.innerHTML,/name="state"/);
    submit(fields);await settled();
    body=JSON.parse(calls.findLast(c=>c.path.endsWith('/clients')&&c.method==='PATCH').body);
    assert.equal(body.city,'Itaguaí');assert.equal(body.district,'Centro');assert.equal('state' in body,false);
  }finally{globalThis.FormData=originalFormData;clearSession();}
});

test('Agendamento: validação de data/hora, conversão e preenchimento no horário de Brasília', () => {
  assert.equal(localSchedule('2027-01-05','08:30'),'2027-01-05T08:30:00');
  assert.throws(()=>localSchedule('2027-02-29','08:30'),/válidas/);
  assert.throws(()=>localSchedule('2027-01-05',''),/data e a hora/);
  assert.throws(()=>localSchedule('2027-01-05','24:00'),/data e a hora/);
  assert.equal(scheduledDate(null),'Não agendado');
  assert.match(scheduledDate('2027-01-05T11:30:00Z'),/05\/01\/2027.*08:30/);
  assert.deepEqual(scheduleFields('2027-01-06T02:00:00Z'),{scheduleDate:'2027-01-05',scheduleTime:'23:00'});
  assert.deepEqual(scheduleFields(null),{scheduleDate:'',scheduleTime:''});
});

test('Atendimentos filtram por agendamento e relatórios/ocorrências mantêm criação', () => {
  Object.assign(state,{from:'2027-01-05',to:'2027-01-06',type:'',city:'',district:'',query:'',actor:'',supervisor:'',status:''});
  const appointment = recordParams({kind:'atendimento'});
  assert.match(appointment.select,/scheduled_at/);
  assert.equal(appointment.and,'(scheduled_at.gte.2027-01-05T03:00:00.000Z,scheduled_at.lt.2027-01-07T03:00:00.000Z)');
  assert.match(appointment.order,/^scheduled_at.asc.nullslast/);
  for(const p of [recordParams(),recordParams({kind:'ocorrencia'})]) assert.match(p.and,/created_at.gte/);
  assert.match(recordParams({kind:'atendimento',filters:false}).order,/^created_at.desc/);
  state.from=state.to='';
});

test('Operacional cria atendimento com data/hora obrigatórios, reagenda e preserva a data de criação; supervisor apenas consulta',async()=>{
  await signIn('op'); await go('atendimento'); registerActions(root);
  record.kind='atendimento';record.scheduled_at=null; record.status='pendente';events=[];
  const oldFD=globalThis.FormData;
  globalThis.FormData=class { constructor(t){return Object.entries(t.fields);} };
  const settled=async()=>{while(state.busy) await new Promise(resolve=>setImmediate(resolve));};
  const click=async action=>{root.listeners.click({target:{closest:()=>({dataset:{action},disabled:false})}});await settled();};
  const submit=async fields=>{root.listeners.submit({preventDefault(){},target:{getAttribute:()=> 'dialog-form',fields}});await settled();};
  const fields={client:'c1',supervisor:'sup',description:'Atendimento de teste',scheduleDate:'2027-01-05',scheduleTime:'08:30'};
  try {
    await click('new:atendimento');
    assert.match(root.innerHTML,/type="date" name="scheduleDate" required/);
    assert.match(root.innerHTML,/type="time" name="scheduleTime" required/);
    let count=calls.filter(c=>c.path.endsWith('/go703_create_record')).length;
    await submit({...fields,scheduleTime:''});
    assert.match(root.innerHTML,/Informe a data e a hora/);
    assert.equal(calls.filter(c=>c.path.endsWith('/go703_create_record')).length,count);
    assert.match(root.innerHTML,/value="2027-01-05"/);
    await submit(fields);
    const create=JSON.parse(calls.findLast(c=>c.path.endsWith('/go703_create_record')).body);
    assert.equal(create.p_scheduled_local,'2027-01-05T08:30:00');
    assert.match(root.innerHTML,/05\/01\/2027.*08:30/);
    assert.equal(state.data.records[0].created,record.created_at);
    assert.equal(state.data.records[0].scheduled,'2027-01-05T11:30:00.000Z');
    assert.equal(canScheduleRecord(state.data.records[0]),true);
    assert.equal(canScheduleRecord({...state.data.records[0],status:'concluido'}),false);
    await click('reschedule:r1');
    assert.match(root.innerHTML,/value="08:30"/);
    assert.match(root.innerHTML,/value="2027-01-05"/);
    await submit({scheduleDate:'2027-01-06',scheduleTime:'15:15'});
    assert.match(root.innerHTML,/06\/01\/2027.*15:15/);
    assert.match(root.innerHTML,/Agendamento alterado/);
    assert.equal(state.data.records[0].created,record.created_at);
    await signIn('sup'); await go('atendimento','r1');
    assert.match(root.innerHTML,/06\/01\/2027.*15:15/);
    assert.doesNotMatch(root.innerHTML,/reschedule:r1/);
    assert.equal(canScheduleRecord(state.data.records[0]),false);
    await assert.rejects(rescheduleRecord('r1','2027-01-07','11:00'),/Sem permissão/);
    await signIn('op');await go('ocorrencia');await click('new:ocorrencia');
    assert.doesNotMatch(root.innerHTML,/name="schedule(Date|Time)"/);
    await submit(fields);
    assert.equal(JSON.parse(calls.findLast(c=>c.path.endsWith('/go703_create_record')).body).p_scheduled_local,null);
  } finally {
    globalThis.FormData=oldFD;clearSession();record.kind='atendimento';record.scheduled_at=null;record.status='pendente';events=[];
  }
});

test('Atendimento antigo: não recebe data fictícia e pode ser agendado pelo operacional',async()=>{
  await signIn('op'); await go('atendimento','r1');
  assert.match(root.innerHTML,/Não agendado/);
  assert.match(root.innerHTML,/Definir agendamento/);
  clearSession();
});
