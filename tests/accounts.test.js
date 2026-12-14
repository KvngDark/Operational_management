import test from 'node:test';
import assert from 'node:assert/strict';
import { state } from '../js/core/state.js?v=6.3.1';
import { accountRoles, canEditAccount, createAccount, updateAccount } from '../js/admin/accounts.js?v=6.3.1';
import { statusCharts, statusDistribution, activityChart } from '../js/admin/charts.js?v=6.3.1';
import { peopleView } from '../js/admin/views.js?v=6.3.1';
import { resetAdmin } from '../js/admin/service.js?v=6.3.1';
const people = [{id:'root',name:'Raiz',role:'superadministrador',active:true},{id:'a',name:'Admin',role:'administrador',active:true},{id:'s',name:'<teste>',role:'supervisor',active:true},{id:'b',name:'Outro admin',role:'administrador',active:true},{id:'o',name:'Operacional',role:'operacional',active:true}];
const calls=[];
function login(id){state.user=id;state.data.people=people;state.session={access_token:'mock',expires_at:Date.now()/1000+3600};resetAdmin();state.admin.people=people.filter(p=>p.role!=='superadministrador');calls.length=0;}
globalThis.fetch=async(url,opts)=>{calls.push({url,body:JSON.parse(opts.body),auth:opts.headers.Authorization});return new Response(JSON.stringify({id:'new'}),{status:200});};
const form={name:'Pessoa',email:'pessoa@example.com',password:'Senha-ficticia-123',confirm_password:'Senha-ficticia-123',role:'administrador',confirm_email:'yes'};
test('Superadmin pode criar administrador, mas não supervisor nem superadmin',async()=>{
 login('root');assert.deepEqual(accountRoles(),['administrador']);state.admin.createUser=true;assert.match(peopleView(true),/Novo administrador/);assert.doesNotMatch(peopleView(true),/<option value="superadministrador"/);await createAccount(form);assert.match(calls[0].url,/functions\/v1\/go63-create-user$/);assert.equal(calls[0].auth,'Bearer mock');await assert.rejects(createAccount({...form,role:'supervisor'}),/não autorizada/);await assert.rejects(createAccount({...form,role:'superadministrador'}),/não autorizada/);assert.equal(calls.length,1);
});
test('Admin cadastra os três papéis permitidos, valida senha e confirmação de e-mail',async()=>{
 login('a');assert.deepEqual(accountRoles(),['operacional','supervisor','administrador']);for(const role of accountRoles()) await createAccount({...form,role});assert.equal(calls.length,3);await assert.rejects(createAccount({...form,confirm_password:'diferente'}),/Confira as senhas/);await assert.rejects(createAccount({...form,confirm_email:''}),/Confirme/);assert.equal(calls.length,3);
});
test('Admin edita função e situação, não a própria conta ou a do superadmin',async()=>{
 login('a');assert.equal(canEditAccount(people[0]),false);assert.equal(canEditAccount(people[1]),false);assert.equal(canEditAccount(people[3]),true);state.admin.editUser='s';assert.match(peopleView(),/&lt;teste&gt;/);await updateAccount({name:'Supervisor teste',role:'operacional',active:'false'});assert.deepEqual(calls[0].body,{p_id:'s',p_name:'Supervisor teste',p_role:'operacional',p_active:false});state.admin.editUser='a';await assert.rejects(updateAccount({name:'Admin',role:'supervisor',active:'false'}),/não autorizada/);
});
test('Operacional e supervisor não podem iniciar cadastro ou edição de contas',async()=>{
 for(const id of ['o','s']){login(id);assert.deepEqual(accountRoles(),[]);await assert.rejects(createAccount(form),/não autorizada/);state.admin.editUser='b';await assert.rejects(updateAccount({name:'Teste',role:'operacional',active:'true'}),/não autorizada/);assert.equal(calls.length,0);}
});
test('Gráficos de status: proporções corretas, filtros acessíveis e estado vazio',()=>{
 const s={done:60,progress:15,pending:25};const d=statusDistribution(s);assert.equal(d.total,100);assert.equal(d.done,60);assert.equal(d.progressEnd,75);const h=statusCharts(s,'pendente');assert.match(h,/60%/);assert.match(h,/admin-status:pendente" aria-pressed="true"/);assert.match(statusCharts({}),/Nenhum atendimento/);assert.doesNotMatch(statusCharts({}),/NaN|Infinity/);assert.match(activityChart({assigned:2,created:4},true),/Atribuídos ao funcionário/);
});
