import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,normalize,palette,foreground,validLogo} from '../js/branding/model.js?v=7.0.1';
import {branding,brandingError,loadBranding,saveBranding} from '../js/branding/service.js?v=7.0.1';
import {brandingView,formBranding} from '../js/branding/views.js?v=7.0.1';
import {state} from '../js/core/state.js?v=7.0.1';
import {allowedPage} from '../js/core/permissions.js?v=7.0.1';

test('Marca: valida cores, tema e imagens; rejeita URL, SVG e CSS injetado',()=>{
 const b=normalize({primary:'red;display:none',menu:'#ABCDEF',theme:'unknown',logo:'https://example.com/logo.svg'});
 assert.equal(b.primary,defaults.primary);assert.equal(b.menu,'#abcdef');assert.equal('theme' in b,false);assert.equal(b.logo,'');
 assert.equal(validLogo('data:image/svg+xml,<svg/>'),false);
 assert.equal(validLogo('iVBORw0KGgo'+ 'A'.repeat(220000)),false);
});
test('Marca: contraste automático dos botões e menu',()=>{
 assert.equal(foreground('#ffffff'),'#000000');assert.equal(foreground('#000000'),'#ffffff');
 const p=palette({...defaults,primary:'#ffffff',menu:'#000000'},'dark');
 assert.equal(p['--brand-on-primary'],'#000000');assert.equal(p['--brand-on-menu'],'#ffffff');
});
test('Marca: leitura pública sem token e edição usa RPC autenticada; HTML escapado',async()=>{
 const b={...defaults,system_name:'<img onerror=alert(1)>',theme:'dark'};
 const seen=[];
 globalThis.fetch=async(url,opts)=>{seen.push({url,opts});return new Response(JSON.stringify(b));};
 state.session={access_token:'mock-token',expires_at:Date.now()/1000+6000};
 await loadBranding();assert.equal(branding.system_name,b.system_name);assert.equal(seen[0].opts.headers.Authorization,undefined);
 assert.match(brandingView(),/&lt;img onerror=alert\(1\)&gt;/);assert.doesNotMatch(brandingView(),/<img onerror=/);
 await saveBranding(b);assert.match(seen[1].url,/go65_save_branding$/);assert.equal(seen[1].opts.headers.Authorization,'Bearer mock-token');
 assert.deepEqual(JSON.parse(seen[1].opts.body),{p_settings:{...b,theme:'light'}});
 assert.equal('theme' in branding,false);assert.doesNotMatch(brandingView(),/name="theme"/);
});
test('Marca: falha na consulta não derruba login nem perde a última marca',async()=>{
 const before=branding.system_name;globalThis.fetch=async()=>{throw Error('offline');};
 await loadBranding();assert.equal(branding.system_name,before);assert.match(brandingError,/Não foi possível/);
});
test('Marca: remover logotipo e restaurar padrões preserva permissões anteriores',async()=>{
 assert.equal((await formBranding({...defaults,remove_logo:'on'})).logo,'');
 state.data.people=[{id:'s',role:'supervisor',active:true},{id:'a',role:'administrador',active:true}];state.user='s';assert.equal(allowedPage('configuracoes'),false);state.user='a';assert.equal(allowedPage('configuracoes'),true);
});
