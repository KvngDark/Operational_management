import test from 'node:test';
import assert from 'node:assert/strict';
import { loginAndLoad } from '../js/core/startup.js?v=7.0.3';
import { clearSession } from '../js/services/auth.js?v=7.0.3';
import { state } from '../js/core/state.js?v=7.0.3';
import { allowedPage } from '../js/core/permissions.js?v=7.0.3';
const root={innerHTML:''};
globalThis.document={querySelector:()=>root,querySelectorAll:()=>[]};
const people=['operacional','supervisor','administrador','superadministrador'].map(role=>({id:role,name:role,role,active:true}));
const raw={id:'r1',client_id:'c1',supervisor_id:'supervisor',created_by:'operacional',kind:'atendimento',status:'pendente',created_at:'2026-12-14T10:00:00Z',scheduled_at:'2027-01-05T11:30:00Z',client:{id:'c1',name:'Cliente fictício',phone:'000',city:'Itaguaí',district:'Centro'}};
const adminRow={id:raw.id,status:raw.status,created_at:raw.created_at,scheduled_at:raw.scheduled_at,client_name:'Cliente fictício',city:'Itaguaí',district:'Centro',supervisor_name:'Supervisor',author_name:'Operacional'};
let role, mode='normal'; const calls=[];
globalThis.fetch=async(url,opts)=>{
  const path=new URL(url).pathname; calls.push({path,authorization:opts.headers.Authorization});
  if(path==='/auth/v1/token' && mode==='credentials') return new Response(JSON.stringify({error_code:'invalid_credentials',msg:'Invalid login credentials'}),{status:400});
  if(path==='/auth/v1/token' && mode==='unconfirmed') return new Response(JSON.stringify({error_code:'email_not_confirmed',msg:'Email not confirmed'}),{status:400});
  if(path==='/auth/v1/token' && mode==='network') throw Error('network');
  if(path==='/auth/v1/token') return new Response(JSON.stringify({user:{id:role},access_token:'fake-token',refresh_token:'fake-refresh',expires_in:3600}));
  assert.equal(path,'/rest/v1/rpc/go70_bootstrap');
  assert.equal(opts.headers.Authorization,'Bearer fake-token');
  if(mode==='rpc-missing') return new Response(JSON.stringify({code:'PGRST202',message:'function missing'}),{status:404});
  if(mode==='denied') return new Response(JSON.stringify({message:'Conta sem perfil ativo'}),{status:403});
  const p=people.find(x=>x.id===role);
  const data={role,people:role==='operacional'?people:[p],summary:{},records:[],events:[]};
  if(role==='administrador'){data.summary={total:1,pending:1,progress:0,done:0};data.records=[adminRow];}
  else if(role==='superadministrador'){data.summary={total:4,active:4,administrators:1};}
  else {data.summary={a_total:1,a_pending:1,a_progress:0,a_done:0,total:1,by_supervisor:[]};data.records=[raw];}
  if(mode==='mismatch') data.role='superadministrador';
  return new Response(JSON.stringify(data));
};
for(const [r,title] of [['operacional','Visão geral da operação'],['supervisor','Meus atendimentos'],['administrador','Visão geral da empresa'],['superadministrador','Painel do superadministrador']]) test('Login '+r+' usa duas chamadas e mantém o painel correto',async()=>{
  role=r;mode='normal';calls.length=0;
  try{
    await loginAndLoad('teste@example.invalid','fake-password');
    assert.equal(state.user,r);assert.match(root.innerHTML,new RegExp(title));
    assert.equal(calls.length,2);assert.equal(calls[0].authorization,undefined);
    assert.match(state.loginTiming,/2 requisição/);assert.match(root.innerHTML,/Desempenho do login/);assert.match(root.innerHTML,/id="personal-theme"/);
    assert.equal(allowedPage('admin-clientes'),r==='administrador');
    if(r==='superadministrador') assert.doesNotMatch(root.innerHTML,/Cliente fictício/);
    else { assert.match(root.innerHTML,/Cliente fictício/); assert.match(root.innerHTML,/05\/01\/2027.*08:30/); }
  }finally{clearSession();}
  assert.equal(state.loginTiming,'');assert.equal(state.data.people.length,0);
});
test('Perfil inativo rejeita login e não mantém credenciais',async()=>{
  role='supervisor';mode='denied';await assert.rejects(loginAndLoad('x','y'),/Conta sem perfil ativo/);assert.equal(state.session,null);assert.equal(state.user,'');
});
test('Resposta inicial com papel divergente não é aceita',async()=>{
  role='supervisor';mode='mismatch';await assert.rejects(loginAndLoad('x','y'),/LOGIN-07|LOGIN-08/);assert.equal(state.session,null);assert.equal(state.admin,null);
});

for(const [failure,code] of [['credentials','LOGIN-04'],['unconfirmed','LOGIN-03'],['network','LOGIN-01'],['rpc-missing','LOGIN-08']]) test('Falha de login identificada: '+failure,async()=>{
 role='administrador';mode=failure;calls.length=0;
 await assert.rejects(loginAndLoad(' teste@example.invalid ','fake-password'),new RegExp(code));
 assert.equal(state.session,null);assert.equal(state.user,'');assert.equal(state.admin,null);
 assert.equal(calls.length,failure==='rpc-missing'?2:1);
});
