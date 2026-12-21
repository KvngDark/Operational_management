import { request, rpc } from '../services/api.js?v=7.0.2';
import { normalize, defaults, palette } from './model.js?v=7.0.2';
import { currentTheme } from './theme.js?v=7.0.2';
export let branding = normalize(defaults);
export let brandingError = '';
let revision=0;
export function logoSrc(b=branding) { return b.logo ? 'data:image/png;base64,'+b.logo : ''; }
import { icon } from '../views/icons.js?v=7.0.2';
export function themeButtonContent() {
    const dark = currentTheme() === 'dark';
    return { label: dark ? 'Ativar tema claro' : 'Ativar tema escuro', icon: icon(dark ? 'sun' : 'moon') };
}
export function applyAppearance() {
    if (!globalThis.document?.documentElement) return;
    const root=document.documentElement;
    const theme=currentTheme();
    root.dataset.theme=theme;
    for(const [k,v] of Object.entries(palette(branding,theme))) root.style.setProperty(k,v);
    const control=document.querySelector('#personal-theme');
    if(control) {
        const b = themeButtonContent();
        control.innerHTML = b.icon;
        control.setAttribute('aria-label', b.label);
        control.title = b.label;
    }
    const preview=document.querySelector('#brand-preview');
    if(preview) {
        preview.dataset.theme=theme;
        for(const [k,v] of Object.entries(palette({primary:preview.dataset.primary,secondary:preview.dataset.secondary,menu:preview.dataset.menu},theme))) preview.style.setProperty(k,v);
    }
}
export function applyBranding() {
    if (!globalThis.document?.documentElement) return;
    applyAppearance();
    document.title=branding.system_name+' · Gestão Operacional 7.0.2';
    for(const node of document.querySelectorAll('[data-brand-name]')) node.textContent=branding.system_name;
    for(const node of document.querySelectorAll('[data-brand-company]')) node.textContent=branding.company_name;
    for(const node of document.querySelectorAll('[data-brand-login]')) node.textContent=branding.login_title;
    for(const node of document.querySelectorAll('[data-brand-mark]')) {
        const img=node.querySelector('img'), fallback=node.querySelector('.brand-fallback');
        if(img){if(branding.logo){img.src=logoSrc();img.hidden=false;}else{img.removeAttribute('src');img.hidden=true;}}
        if(fallback) fallback.style.display=branding.logo?'none':'';
    }
    const favicon=document.querySelector('#brand-favicon');
    if(favicon){if(branding.logo)favicon.href=logoSrc();else favicon.removeAttribute('href');}
}
export async function loadBranding() {
    const requestRevision=++revision;
    try {
        const {out}=await request('/rest/v1/rpc/go65_branding',{method:'POST',body:{},auth:false});
        if(!out || typeof out!=='object' || Array.isArray(out)) throw Error('Resposta inválida');
        if(requestRevision===revision){branding=normalize(out); brandingError=''; applyBranding();}
    } catch { if(requestRevision===revision) brandingError='Não foi possível consultar a identidade visual. Confira o SQL 23 e a conexão; a última aparência disponível será mantida.'; }
    return branding;
}
export async function saveBranding(value) {
    ++revision;
    const b=normalize(value);
    // SQL 23 exige o campo legado. Ele não determina a aparência de nenhum usuário.
    const out=await rpc('go65_save_branding',{p_settings:{...b,theme:'light'}});
    ++revision; branding=normalize(out); brandingError=''; applyBranding();
    return branding;
}
/** Reencodifica imagens raster no navegador; não aceita SVG, URLs ou arquivos animados. */
export async function prepareLogo(file) {
    if(!file || !file.size) return '';
    if(!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size>2*1024*1024) throw Error('Escolha uma imagem PNG, JPEG ou WebP de até 2 MB.');
    let bitmap;
    try {
        bitmap=await createImageBitmap(file);
        if(bitmap.width*bitmap.height>16000000) throw Error('Imagem muito grande. Use até 16 megapixels.');
        const scale=Math.min(1,192/Math.max(bitmap.width,bitmap.height));
        const c=document.createElement('canvas'); c.width=Math.max(1,Math.round(bitmap.width*scale)); c.height=Math.max(1,Math.round(bitmap.height*scale));
        c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);
        const encoded=c.toDataURL('image/png').split(',')[1];
        if(!encoded || encoded.length>220000) throw Error('Logotipo muito pesado após a conversão. Use uma imagem mais simples.');
        return encoded;
    } finally { bitmap?.close(); }
}
