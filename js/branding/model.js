/** Identidade pública: nenhum dado de cliente, usuário ou credencial. */
export const defaults = Object.freeze({system_name:'Gestão Operacional',company_name:'Central de operações',primary:'#3659e3',secondary:'#25458b',menu:'#ffffff',login_title:'Bem-vindo de volta',logo:''});
export const validColor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
export const validLogo = v => typeof v === 'string' && (v === '' || (v.length <= 220000 && /^iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(v)));
export function normalize(value = {}) {
    const v = value || {};
    const text = (key,max) => typeof v[key] === 'string' && v[key].trim() && !/[\x00-\x1f\x7f]/.test(v[key]) ? v[key].trim().slice(0,max) : defaults[key];
    return { system_name:text('system_name',60),company_name:text('company_name',80),primary:validColor(v.primary)?v.primary.toLowerCase():defaults.primary,secondary:validColor(v.secondary)?v.secondary.toLowerCase():defaults.secondary,menu:validColor(v.menu)?v.menu.toLowerCase():defaults.menu,login_title:text('login_title',90),logo:validLogo(v.logo)?v.logo:'' };
}
function luminance(hex) {
    const channels = hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;
}
export const foreground = hex => luminance(hex) > .179 ? '#000000' : '#ffffff';
function mix(a,b,t) { return '#'+a.slice(1).match(/../g).map((s,i)=>Math.round(parseInt(s,16)*(1-t)+parseInt(b.slice(1+i*2,3+i*2),16)*t).toString(16).padStart(2,'0')).join(''); }
function contrast(a,b) { const x=luminance(a),y=luminance(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
function readable(color,bg) { const target=foreground(bg); for(let i=0;i<=20;i++){const c=mix(color,target,i/20);if(contrast(c,bg)>=4.5)return c;}return target; }
export function palette(value, theme='light') {
    const b=normalize(value), dark=theme==='dark', surface=dark?'#182236':'#ffffff';
    // A cor da empresa permanece como base, mas o menu claro escurece no modo escuro.
    const menu=dark && luminance(b.menu)>.179 ? mix(b.menu,'#101827',.87) : b.menu;
    return {'--brand-primary':b.primary,'--brand-on-primary':foreground(b.primary),'--brand-secondary':b.secondary,'--brand-on-secondary':foreground(b.secondary),'--brand-menu':menu,'--brand-on-menu':foreground(menu),'--brand-accent-text':readable(b.primary,surface),'--brand-menu-active':mix(menu,foreground(menu),.13),'--brand-hero':mix(b.secondary,'#000000',.55),'--brand-hero-end':mix(b.primary,'#000000',.55)};
}
