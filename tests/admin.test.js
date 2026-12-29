import test from 'node:test';
import assert from 'node:assert/strict';
import { state } from '../js/core/state.js?v=7.0.3';
import { allowedPage,isAdmin,isSuperAdmin,isOps } from '../js/core/permissions.js?v=7.0.3';
import { go,loadView } from '../js/core/navigation.js?v=7.0.3';
import { clearSession,acceptSession } from '../js/services/auth.js?v=7.0.3';
import { loadProfiles } from '../js/services/data.js?v=7.0.3';
import { loadAdminView } from '../js/admin/service.js?v=7.0.3';
import { registerActions } from '../js/core/actions.js?v=7.0.3';
const root={innerHTML:'',listeners:{},addEventListener(name,fn){this.listeners[name]=fn;}};
globalThis.document={querySelector:()=>root,querySelectorAll:()=>[],createElement:()=>({remove(){}}),body:{append(){}}};
const people=[{id:'a',name:'Admin',role:'administrador',active:true},{id:'s',name:'Técnico <teste>',role:'supervisor',active:true},{id:'o',name:'Operacional',role:'operacional',active:true},{id:'super',name:'Proprietário',role:'superadministrador',active:true}];
const row={id:'r',status:'pendente',created_at:'2026-12-01T09:00:00Z',scheduled_at:'2027-01-05T11:30:00Z',client_name:'Cliente fictício',city:'Itaguaí',district:'Centro',supervisor_name:'Técnico',author_name:'Operacional'};
const customer={id:'c1',name:'Cliente <teste>',phone:'(00) 00000-0000',city:'Itaguaí',district:'Centro',created_at:row.created_at,creator_name:'Operacional',creator_role:'operacional'};
let addressDenied=false;
const calls=[];
globalThis.fetch=async(url,opts)=>{
  const path=new URL(url).pathname.split('/').pop(), body=opts.body?JSON.parse(opts.body):{};
  calls.push({path,body}); let result;
  if(path==='profiles') result=people.filter(p=>p.id===state.session.user.id);
  else if(path==='go62_people') result=isSuperAdmin()?[people[0]]:[people[1],people[2]];
  else if(path==='go62_dashboard') result={total:12,pending:4,progress:3,done:5,assigned:7,created:5,closed_by:2,notes_by:3,employee:body.p_employee?people[1]:null};
  else if(path==='go62_appointments') result=body.p_status==='concluido'?[]:[row];
  else if(path==='go62_appointment') result={...row,client_id:'c1',description:'<script>teste</script>',history:[{id:'e',event_type:'status',actor_role:'supervisor',actor_name:'Técnico',old_status:'em_andamento',new_status:'pendente',body:'Motivo de teste',created_at:row.created_at},{id:'e2',event_type:'baixa',actor_role:'supervisor',actor_name:'Técnico',is_visit_report:true,body:'Relato de campo',created_at:row.created_at}]};
  else if(path==='go632_clients') result=Array.from({length:body.p_offset===0?26:1},(_,i)=>({...customer,id:i===0?'c1':'c'+(i+1)}));
  else if(path==='go632_client') result={client:customer,summary:{total:3,done:1,pending:1,progress:1},records:body.p_status==='concluido'?[]:[row]};
  else if(path==='go4_address') {
    if(addressDenied) return new Response(JSON.stringify({message:'Acesso não autorizado'}),{status:403});
    result={email:'cliente@example.com',street:'Rua fictícia',number:'10'};
  }
  else if(path==='go62_platform') result={total:4,active:4,administrators:1,active_administrators:1,operational:1,supervisors:1};
  else throw Error('Endpoint inesperado '+path);
  return new Response(JSON.stringify(result));
};
async function signIn(id){clearSession();acceptSession({user:{id},access_token:'mock',refresh_token:'mock',expires_in:3600});await loadProfiles();calls.length=0;}

test('Administrador: indicadores reais via RPC e navegação separada',async()=>{
  await signIn('a'); assert.ok(isAdmin());assert.equal(isOps(),false);assert.equal(allowedPage('clientes'),false);assert.equal(allowedPage('administradores'),false);
  await go('dashboard');assert.match(root.innerHTML,/Visão geral da empresa/);assert.match(root.innerHTML,/42%/);assert.match(root.innerHTML,/admin-donut/);assert.match(root.innerHTML,/Novo usuário/);assert.match(root.innerHTML,/Cliente fictício/);assert.match(root.innerHTML,/Itaguaí \/ Centro/);assert.deepEqual(calls.map(c=>c.path).sort(),['go62_appointments','go62_dashboard']);
});
test('Perfil do funcionário: escopo, filtro e contadores individuais',async()=>{
  await go('usuarios');assert.match(root.innerHTML,/Ver painel/);assert.match(root.innerHTML,/Técnico &lt;teste&gt;/);
  await go('usuarios','s');assert.match(root.innerHTML,/Painel de Técnico &lt;teste&gt;/);assert.match(root.innerHTML,/Atribuídos ao funcionário/);
  state.admin.status='concluido';await loadView();assert.equal(state.admin.records.length,0);assert.deepEqual(calls.at(-1).body,{p_employee:'s',p_status:'concluido',p_offset:0});
});
test('Detalhe administrativo: descrição escapada e motivo de pendência no histórico',async()=>{
  await go('admin-detalhe','r');assert.match(root.innerHTML,/Motivo de teste/);assert.match(root.innerHTML,/Atendimento concluído · Relato do atendimento/);assert.match(root.innerHTML,/Relato de campo/);assert.match(root.innerHTML,/&lt;script&gt;teste&lt;\/script&gt;/);assert.doesNotMatch(root.innerHTML,/data-action="return-pending/);assert.doesNotMatch(root.innerHTML,/data-action="close/);
});
test('Superadmin: indicadores técnicos sem consulta de clientes ou atendimentos',async()=>{
  await signIn('super');assert.ok(isSuperAdmin());assert.equal(state.admin,null);await go('dashboard');assert.match(root.innerHTML,/Painel do superadministrador/);assert.match(root.innerHTML,/Novo administrador/);assert.deepEqual(calls.map(c=>c.path),['go62_platform']);
  await go('administradores');assert.match(root.innerHTML,/Administradores da empresa/);assert.doesNotMatch(root.innerHTML,/Ver painel/);await assert.rejects(go('admin-detalhe','r'),/Sem permissão/);
});
test('Operacional e supervisor não navegam para áreas privilegiadas',async()=>{
  for(const id of ['o','s']){await signIn(id);assert.equal(allowedPage('configuracoes'),false);assert.equal(allowedPage('admin-atendimentos'),false);await assert.rejects(loadAdminView(),/Sem permissão/);}
  clearSession();assert.equal(state.admin,null);
});

async function clickAction(action) {
  root.listeners.click({target:{closest:()=>({dataset:{action},disabled:false})}});
  for(let n=0;n<100 && state.busy;n++) await new Promise(resolve=>setTimeout(resolve,5));
  assert.equal(state.busy,false);
}
test('Atalhos de cadastro abrem o formulário correto nos dois painéis',async()=>{
  registerActions(root);
  for(const id of ['a','super']) {
    await signIn(id); await go('dashboard');
    assert.match(root.innerHTML,/data-action="admin-account-shortcut"/);
    await clickAction('admin-account-shortcut');
    assert.equal(state.page,id==='a'?'usuarios':'administradores');
    assert.equal(state.admin.createUser,true);
    assert.match(root.innerHTML,/id="admin-create-account"/);
    if(id==='super') assert.doesNotMatch(root.innerHTML,/<option value="supervisor"/);
    else assert.match(root.innerHTML,/<option value="supervisor"/);
    await clickAction('admin-account-cancel');
    assert.doesNotMatch(root.innerHTML,/id="admin-create-account"/);
  }
  clearSession();
});

 test('Admin: clientes paginados, origem do cadastro, contatos, gráficos e histórico',async()=>{
  await signIn('a'); registerActions(root); await go('admin-clientes');
  assert.equal(state.admin.clients.length,25); assert.equal(state.admin.more,true);
  assert.match(root.innerHTML,/Cadastrado por/); assert.match(root.innerHTML,/Cidade \/ Bairro/); assert.match(root.innerHTML,/Itaguaí \/ Centro/); assert.match(root.innerHTML,/Cliente &lt;teste&gt;/);
  assert.doesNotMatch(root.innerHTML,/cliente@example.com/);
  await clickAction('admin-page:next'); assert.equal(state.admin.clients.length,1);
  await clickAction('admin-client:c1'); assert.match(root.innerHTML,/Telefone/);
  assert.match(root.innerHTML,/cliente@example.com/); assert.match(root.innerHTML,/Rua fictícia, 10/);
  assert.match(root.innerHTML,/admin-donut/); assert.match(root.innerHTML,/33%/);
  assert.match(root.innerHTML,/Cadastrado por/); assert.match(root.innerHTML,/Abrir atendimento/);
  assert.doesNotMatch(root.innerHTML,/Editar cadastro|Remover cliente/);
  await clickAction('admin-status:concluido'); assert.deepEqual(calls.findLast(c=>c.path==='go632_client').body,{p_client:'c1',p_status:'concluido',p_offset:0});
  await clickAction('admin-status:todos'); await clickAction('admin-record:r');
  assert.equal(state.admin.client,null); assert.equal(state.privateAddress,null);
  assert.match(root.innerHTML,/Motivo de teste/); await clickAction('admin-back');
  assert.match(root.innerHTML,/cliente@example.com/);
  addressDenied=true; await loadView(); assert.equal(state.privateAddress,null); assert.equal(state.addressError,'Acesso não autorizado');
  addressDenied=false; await go('dashboard'); assert.equal(state.admin.client,null); assert.equal(state.privateAddress,null);
  clearSession();
});
test('Clientes administrativos inacessíveis aos demais papéis',async()=>{
  for(const id of ['super','s','o']){await signIn(id);assert.equal(allowedPage('admin-clientes'),false);await assert.rejects(go('admin-clientes'),/Sem permissão/);}
  clearSession();
});

test('Admin e ficha de cliente exibem horário agendado, sem botão de edição',async()=>{
 await signIn('a');
 for(const [page,detail] of [['dashboard',''],['usuarios','s'],['admin-clientes','c1'],['admin-detalhe','r']]){
  await go(page,detail);
  assert.match(root.innerHTML,/Agendado para/);
  assert.match(root.innerHTML,/05\/01\/2027.*08:30/);
  assert.doesNotMatch(root.innerHTML,/data-action="reschedule:/);
 }
 clearSession();
});
