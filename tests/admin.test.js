import test from 'node:test';
import assert from 'node:assert/strict';
import { state } from '../js/core/state.js?v=6.3.1';
import { allowedPage,isAdmin,isSuperAdmin,isOps } from '../js/core/permissions.js?v=6.3.1';
import { go,loadView } from '../js/core/navigation.js?v=6.3.1';
import { clearSession,acceptSession } from '../js/services/auth.js?v=6.3.1';
import { loadProfiles } from '../js/services/data.js?v=6.3.1';
import { loadAdminView } from '../js/admin/service.js?v=6.3.1';
import { registerActions } from '../js/core/actions.js?v=6.3.1';
const root={innerHTML:'',listeners:{},addEventListener(name,fn){this.listeners[name]=fn;}};
globalThis.document={querySelector:()=>root,querySelectorAll:()=>[],createElement:()=>({remove(){}}),body:{append(){}}};
const people=[{id:'a',name:'Admin',role:'administrador',active:true},{id:'s',name:'Técnico <teste>',role:'supervisor',active:true},{id:'o',name:'Operacional',role:'operacional',active:true},{id:'super',name:'Proprietário',role:'superadministrador',active:true}];
const row={id:'r',status:'pendente',created_at:'2026-12-01T09:00:00Z',client_name:'Cliente fictício',city:'Itaguaí',state:'RJ',supervisor_name:'Técnico',author_name:'Operacional'};
const calls=[];
globalThis.fetch=async(url,opts)=>{
  const path=new URL(url).pathname.split('/').pop(), body=opts.body?JSON.parse(opts.body):{};
  calls.push({path,body}); let result;
  if(path==='profiles') result=people.filter(p=>p.id===state.session.user.id);
  else if(path==='go62_people') result=isSuperAdmin()?[people[0]]:[people[1],people[2]];
  else if(path==='go62_dashboard') result={total:12,pending:4,progress:3,done:5,assigned:7,created:5,closed_by:2,notes_by:3,employee:body.p_employee?people[1]:null};
  else if(path==='go62_appointments') result=body.p_status==='concluido'?[]:[row];
  else if(path==='go62_appointment') result={...row,description:'<script>teste</script>',history:[{id:'e',event_type:'status',actor_role:'supervisor',actor_name:'Técnico',old_status:'em_andamento',new_status:'pendente',body:'Motivo de teste',created_at:row.created_at}]};
  else if(path==='go62_platform') result={total:4,active:4,administrators:1,active_administrators:1,operational:1,supervisors:1};
  else throw Error('Endpoint inesperado '+path);
  return new Response(JSON.stringify(result));
};
async function signIn(id){clearSession();acceptSession({user:{id},access_token:'mock',refresh_token:'mock',expires_in:3600});await loadProfiles();calls.length=0;}

test('Administrador: indicadores reais via RPC e navegação separada',async()=>{
  await signIn('a'); assert.ok(isAdmin());assert.equal(isOps(),false);assert.equal(allowedPage('clientes'),false);assert.equal(allowedPage('administradores'),false);
  await go('dashboard');assert.match(root.innerHTML,/Visão geral da empresa/);assert.match(root.innerHTML,/42%/);assert.match(root.innerHTML,/admin-donut/);assert.match(root.innerHTML,/Novo usuário/);assert.match(root.innerHTML,/Cliente fictício/);assert.deepEqual(calls.map(c=>c.path).sort(),['go62_appointments','go62_dashboard']);
});
test('Perfil do funcionário: escopo, filtro e contadores individuais',async()=>{
  await go('usuarios');assert.match(root.innerHTML,/Ver painel/);assert.match(root.innerHTML,/Técnico &lt;teste&gt;/);
  await go('usuarios','s');assert.match(root.innerHTML,/Painel de Técnico &lt;teste&gt;/);assert.match(root.innerHTML,/Atribuídos ao funcionário/);
  state.admin.status='concluido';await loadView();assert.equal(state.admin.records.length,0);assert.deepEqual(calls.at(-1).body,{p_employee:'s',p_status:'concluido',p_offset:0});
});
test('Detalhe administrativo: descrição escapada e motivo de pendência no histórico',async()=>{
  await go('admin-detalhe','r');assert.match(root.innerHTML,/Motivo de teste/);assert.match(root.innerHTML,/&lt;script&gt;teste&lt;\/script&gt;/);assert.doesNotMatch(root.innerHTML,/data-action="return-pending/);assert.doesNotMatch(root.innerHTML,/data-action="close/);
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
