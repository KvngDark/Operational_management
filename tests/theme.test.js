import test from 'node:test';
import assert from 'node:assert/strict';
import {createThemeController,initTheme,currentTheme,themeMode,setThemeMode} from '../js/branding/theme.js?v=7.0.3';
import {applyAppearance,loadBranding,saveBranding} from '../js/branding/service.js?v=7.0.3';
import {palette,defaults} from '../js/branding/model.js?v=7.0.3';
import {brandingView} from '../js/branding/views.js?v=7.0.3';
import {registerActions} from '../js/core/actions.js?v=7.0.3';
import {state} from '../js/core/state.js?v=7.0.3';
import {render} from '../js/views/layout.js?v=7.0.3';
function media(dark=false) {return {matches:dark,listener:null,addEventListener(type,fn){this.listener=fn;},removeEventListener(){this.listener=null;},change(value){this.matches=value;this.listener?.({matches:value});}};}
function storage() {const map=new Map();return {map,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};}
test('Tema automático segue dispositivo e reage a mudanças',()=>{const m=media(true),events=[];const t=createThemeController({media:m,onChange:(...v)=>events.push(v)});assert.equal(t.mode(),'auto');assert.equal(t.resolved(),'dark');m.change(false);assert.deepEqual(events,[['light','auto']]);t.dispose();assert.equal(m.listener,null);});
test('Preferência manual tem prioridade, persiste e automático remove a chave',()=>{const m=media(true),s=storage();const t=createThemeController({media:m,storage:s});t.set('light');m.change(false);m.change(true);assert.equal(t.resolved(),'light');const other=createThemeController({media:m,storage:s,key:'other'});assert.equal(other.resolved(),'dark');const reload=createThemeController({media:m,storage:s});assert.equal(reload.mode(),'light');reload.set('dark');assert.equal(reload.resolved(),'dark');reload.set('auto');assert.equal(s.map.size,0);assert.equal(reload.resolved(),'dark');m.change(false);assert.equal(reload.resolved(),'light');});
test('Tema inválido ou armazenamento bloqueado não quebra o aplicativo',()=>{const s={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')},removeItem(){throw Error('blocked')}};const t=createThemeController({storage:s});assert.equal(t.resolved(),'light');t.set('dark');t.set('invalid');assert.equal(t.resolved(),'dark');t.set('auto');assert.equal(t.resolved(),'light');});
test('Paleta adapta menu claro sem alterar a cor da marca',()=>{const b={...defaults,menu:'#ffffff',primary:'#aadd11'};const light=palette(b,'light'),dark=palette(b,'dark');assert.equal(light['--brand-menu'],'#ffffff');assert.notEqual(dark['--brand-menu'],'#ffffff');assert.equal(dark['--brand-on-menu'],'#ffffff');assert.equal(dark['--brand-primary'],light['--brand-primary']);});
test('Alteração na interface não consulta banco, preserva tela e ignora tema da empresa',async()=>{
 const m=media(true),s=storage(),control={innerHTML:'',setAttribute(k,v){this[k]=v;}},style={setProperty(){}};
 const preview={dataset:{primary:'#aadd11',secondary:'#000000',menu:'#ffffff'},style,innerHTML:'Prévia em edição'};
 const root={innerHTML:'formulário em edição',listeners:{},addEventListener(k,fn){this.listeners[k]=fn;}};
 const doc={documentElement:{dataset:{},style},querySelector:k=>({'#personal-theme':control,'#brand-preview':preview,'#root':root}[k]??null),querySelectorAll:()=>[]};
 globalThis.document=doc;globalThis.matchMedia=()=>m;globalThis.localStorage=s;
 let requests=0;globalThis.fetch=async()=>{requests++;return new Response(JSON.stringify({...defaults,theme:'light'}));};
 initTheme(applyAppearance);assert.equal(doc.documentElement.dataset.theme,'dark');assert.equal(themeMode(),'auto');
 await loadBranding();assert.equal(doc.documentElement.dataset.theme,'dark');assert.equal(requests,1);
 state.user='u';registerActions(root);root.listeners.click({target:{closest:sel=>sel==='[data-action]'?{dataset:{action:'toggle-theme'}}:null}});
 assert.equal(doc.documentElement.dataset.theme,'light');assert.equal(control['aria-label'],'Ativar tema escuro');assert.match(control.innerHTML,/<svg/);assert.equal(preview.dataset.theme,'light');assert.equal(preview.innerHTML,'Prévia em edição');assert.equal(root.innerHTML,'formulário em edição');assert.equal(requests,1);
 m.change(false);m.change(true);assert.equal(currentTheme(),'light');s.setItem('go.theme:/','light');initTheme(applyAppearance);assert.equal(currentTheme(),'dark');assert.equal(themeMode(),'auto');assert.equal(requests,1);
 assert.doesNotMatch(brandingView(),/name="theme"/);assert.match(brandingView(),/tema claro ou escuro é pessoal/);
 state.user='';
});
