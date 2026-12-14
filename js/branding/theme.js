/** Preferência de aparência do navegador. Nunca armazena identidade ou sessão. */
const modes = ['auto','light','dark'];
export const normalizeMode = value => modes.includes(value) ? value : 'auto';
export function createThemeController({media,storage,key='go.theme',onChange=()=>{}} = {}) {
    let mode='auto';
    try { mode=normalizeMode(storage?.getItem(key)); } catch { /* bloqueio de storage: modo automático */ }
    const resolved=()=>mode==='auto' ? (media?.matches?'dark':'light') : mode;
    const emit=()=>onChange(resolved(),mode);
    const onDeviceChange=()=>{ if(mode==='auto') emit(); };
    if(media?.addEventListener) media.addEventListener('change',onDeviceChange);
    else media?.addListener?.(onDeviceChange);
    return {
        mode:()=>mode, resolved,
        set(value) {
            if(!modes.includes(value)) return;
            mode=value;
            try { if(mode==='auto') storage?.removeItem(key); else storage?.setItem(key,mode); } catch { /* continua válido em memória */ }
            emit();
        },
        dispose() { if(media?.removeEventListener) media.removeEventListener('change',onDeviceChange); else media?.removeListener?.(onDeviceChange); }
    };
}
let controller=createThemeController();
export function initTheme(onChange) {
    controller.dispose();
    let storage, media;
    try { storage=globalThis.localStorage; } catch { /* navegador sem armazenamento */ }
    try { media=globalThis.matchMedia?.('(prefers-color-scheme: dark)'); } catch { /* fallback claro */ }
    // GitHub Pages pode hospedar instalações distintas na mesma origem.
    const path=(globalThis.location?.pathname || '/').replace(/\/index\.html$/,'/').replace(/\/?$/,'/');
    controller=createThemeController({media,storage,key:'go.theme:'+path,onChange});
    onChange?.(controller.resolved(),controller.mode());
}
export const themeMode=()=>controller.mode();
export const currentTheme=()=>controller.resolved();
export const setThemeMode=value=>controller.set(value);
