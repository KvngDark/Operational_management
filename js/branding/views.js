import { esc } from '../utils/formatters.js?v=7.0.1';
import { heading,panel } from '../views/components.js?v=7.0.1';
import { branding, brandingError, prepareLogo, logoSrc } from './service.js?v=7.0.1';
import { defaults, normalize, palette } from './model.js?v=7.0.1';
import { currentTheme } from './theme.js?v=7.0.1';
export function brandingView() {
    const b=branding;
    const text=(key,label,max)=>`<label class="field">${label}<input name="${key}" maxlength="${max}" required value="${esc(b[key])}"></label>`;
    const color=(key,label)=>`<label class="field brand-color">${label}<input type="color" name="${key}" value="${b[key]}"></label>`;
    return heading('Identidade visual','Personalize esta instalação para toda a equipe. As permissões dos usuários não são alteradas.')+panel('Aparência da empresa',`<div class="panelbody">${brandingError?`<p class="notice error">${esc(brandingError)}</p>`:''}<form id="branding-form"><div class="branding-grid"><div class="branding-fields">${text('system_name','Nome do sistema',60)}${text('company_name','Nome da empresa',80)}${text('login_title','Mensagem de boas-vindas',90)}<div class="brand-colors">${color('primary','Cor dos botões')}${color('secondary','Cor secundária')}${color('menu','Cor do menu lateral')}</div><p class="muted">O tema claro ou escuro é pessoal e pode ser alterado no menu lateral.</p><label class="field">Logotipo e ícone do navegador<input type="file" name="logo_file" accept="image/png,image/jpeg,image/webp"></label><label><input type="checkbox" name="remove_logo"> Remover logotipo atual</label><p class="muted">PNG, JPEG ou WebP até 2 MB. Imagens são convertidas para PNG. Não inclua informações privadas: a identidade aparece antes do login.</p><div class="btns"><button type="button" class="btn" id="brand-preview-button">Prévia</button><button type="button" class="btn" id="brand-default-button">Restaurar padrão no formulário</button><button type="submit" class="btn primary">Salvar identidade</button></div><p id="brand-preview-error" role="status"></p></div><div id="brand-preview" class="brand-preview" data-theme="${currentTheme()}" data-primary="${b.primary}" data-secondary="${b.secondary}" data-menu="${b.menu}" style="${Object.entries(palette(b,currentTheme())).map(([k,v])=>`${k}:${v}`).join(';')}">${previewHtml(b)}</div></div></form></div>`);
}
function previewHtml(b) { return `<div class="preview-menu"><div class="preview-mark">${b.logo?`<img src="${logoSrc(b)}" alt="">`:'GO'}</div><div><strong>${esc(b.system_name)}</strong><small>${esc(b.company_name)}</small></div></div><div class="preview-body"><span class="muted">Prévia da tela de login</span><h2>${esc(b.login_title)}</h2><div class="preview-input">E-mail</div><div class="preview-input">Senha</div><span class="preview-btn">Entrar no sistema</span><span class="preview-secondary">Botão secundário</span></div>`; }
export async function formBranding(f) {
    const logo=f.remove_logo ? '' : f.logo_file?.size ? await prepareLogo(f.logo_file) : branding.logo;
    return normalize({...f,logo});
}
export async function previewBranding(form) {
    const error=form.querySelector('#brand-preview-error');
    try {
        const b=await formBranding(Object.fromEntries(new FormData(form))), p=form.querySelector('#brand-preview');
        p.dataset.theme=currentTheme();
        p.dataset.primary=b.primary; p.dataset.secondary=b.secondary; p.dataset.menu=b.menu;
        for(const [k,v] of Object.entries(palette(b,currentTheme())))p.style.setProperty(k,v);
        p.innerHTML=previewHtml(b); error.textContent='';
    } catch(e) {error.textContent=e.message;}
}
export function resetBrandForm(form) {
    for(const [k,v] of Object.entries(defaults)) if(k!=='logo') form.elements[k].value=v;
    form.elements.logo_file.value=''; form.elements.remove_logo.checked=true;
    return previewBranding(form);
}
