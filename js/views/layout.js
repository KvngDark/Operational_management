import { branding, logoSrc } from '../branding/service.js?v=7.0.1';
import { themeMode, currentTheme } from '../branding/theme.js?v=7.0.1';
/** Estrutura do painel e tela de login. */
import { allowedPage, isOps, isAdmin, isSuperAdmin, me } from '../core/permissions.js?v=7.0.1';
import { state } from '../core/state.js?v=7.0.1';
import { $, esc, nav, roleLabel } from '../utils/formatters.js?v=7.0.1';
import { clientPage } from './clients.js?v=7.0.1';
import { btn, field } from './components.js?v=7.0.1';
import { dashboard } from './dashboard.js?v=7.0.1';
import { dialogHtml } from './dialogs.js?v=7.0.1';
import { icon } from './icons.js?v=7.0.1';
import { recordPage } from './records.js?v=7.0.1';
import { report, users } from './reports.js?v=7.0.1';

import { adminDashboard, adminRecord, adminSettings, peopleView } from '../admin/views.js?v=7.0.1';
import { adminClients } from '../admin/clients.js?v=7.0.1';
import { superView } from '../superadmin/views.js?v=7.0.1';

function brandMark() { return `<span class="brandmark" data-brand-mark><img alt="" ${branding.logo?`src="${logoSrc()}"`:"hidden"}><span class="brand-fallback" ${branding.logo?'style="display:none"':''}>${icon("▦")}</span></span>`; }
function themeControl() {
    const options=[['auto','Automático (dispositivo)'],['light','Claro'],['dark','Escuro']];
    return `<div class="personal-theme"><label for="personal-theme">Aparência</label><select id="personal-theme" aria-describedby="personal-theme-status">${options.map(([value,label])=>`<option value="${value}" ${themeMode()===value?'selected':''}>${label}</option>`).join('')}</select><small id="personal-theme-status" aria-live="polite">Em uso: ${currentTheme()==='dark'?'escuro':'claro'}</small></div>`;
}
function menuItems() {
    if (isAdmin()) return [['dashboard','▦','Visão geral'],['admin-atendimentos','▤','Atendimentos'],['admin-clientes','♙','Clientes'],['usuarios','♧','Funcionários'],['configuracoes','⚙','Configurações']];
    if (isSuperAdmin()) return [['dashboard','▦','Visão geral'],['administradores','♧','Administradores'],['configuracoes','⚙','Configurações']];
    return nav.filter(n => allowedPage(n[0]));
}
function content() {
    if (isSuperAdmin()) return superView();
    if (isAdmin()) {
        if (state.page==='configuracoes') return adminSettings();
        if (state.page==='usuarios' && !state.detail) return peopleView();
        if (state.page==='admin-detalhe') return adminRecord();
        if (state.page==='admin-clientes') return adminClients();
        return adminDashboard();
    }
    return state.page === 'dashboard' ? dashboard() : ['clientes','cliente-ficha'].includes(state.page) ? clientPage() : state.page === 'relatorios' ? report() : state.page === 'usuarios' ? users() : recordPage();
}
export function render() {
    if (!state.user || !me()) {
        renderLogin();
        return;
    }
    if (!allowedPage(state.page))
        state.page = 'dashboard';
    $('#root').innerHTML = `<div class="shell"><aside class="sidebar ${state.menu ? 'open' : ''}"><div class="brand">${brandMark()}<span><span data-brand-name>${esc(branding.system_name)}</span><small data-brand-company>${esc(branding.company_name)}</small></span></div><div class="navlabel">ESPAÇO DE TRABALHO</div>${menuItems().map(([p, i, l]) => `<button class="navbtn ${p === state.page ? 'active' : ''}" data-action="go:${p}"><span class="navicon">${icon(i)}</span>${l}</button>`).join('')}${themeControl()}<div class="sidebarfoot">● Supabase conectado<br><span class="mini">Não inserir dados reais</span><button class="navbtn" data-action="refresh">↻ Atualizar dados</button><button class="navbtn mobileonly" data-action="menu">Fechar menu</button></div></aside><div><div class="demo">7.0.1 · PERFORMANCE & PRIVACIDADE · ambiente de homologação</div><header class="topbar"><div class="btns"><button class="btn mobilemenu" aria-label="Abrir menu" data-action="menu">${icon("☰")}</button><span class="crumb"><span data-brand-name>${esc(branding.system_name)}</span> / ${menuItems().find(n => n[0] === state.page)?.[2] || "Detalhes"}</span></div><div class="userbox"><span class="avatar">${esc(me().name.slice(0, 2).toUpperCase())}</span><div><strong>${esc(me().name)}</strong><small>${esc(roleLabel(me().role))}</small></div>${btn('Sair', 'logout')}</div></header><main class="main">${state.note ? `<div class="notice">${esc(state.note)}</div>` : ''}<div class="btns" style="margin-bottom:12px">${btn('↻ Atualizar', 'refresh')}${isOps() ? btn('Medir desempenho', 'benchmark') : ''}${btn('Segurança / MFA', 'mfa')}</div><details class="password-settings"><summary>Alterar minha senha</summary><form id="change-password" class="account-form"><div class="account-grid"><label class="field">Nova senha<input type="password" name="password" required minlength="12" maxlength="72" autocomplete="new-password"></label><label class="field">Confirmar nova senha<input type="password" name="confirm_password" required minlength="12" maxlength="72" autocomplete="new-password"></label></div><button type="submit" class="btn primary">Alterar senha</button></form></details>${state.loginTiming ? `<details class="password-settings"><summary>Desempenho do login</summary><p class="muted">${esc(state.loginTiming)}</p></details>` : ''}${state.bench ? `<div class="notice">${esc(state.bench)}</div>` : ''}${content()}</main><nav class="bottomnav" aria-label="Navegação móvel">${menuItems().slice(0, 4).map(([p, i, l]) => `<button class="${p === state.page ? 'active' : ''}" data-action="go:${p}">${icon(i)}${p === 'dashboard' ? 'Início' : l}</button>`).join('')}<button data-action="menu">${icon('☰')}Mais</button></nav></div>${dialogHtml()}</div>`;
    state.note = '';
    document.querySelectorAll('button[data-action]').forEach(b => b.type = 'button');
}

export function renderLogin() {
    document.querySelector('#root').innerHTML = `<div class="brand-login"><section class="panel" style="width:min(440px,100%);padding:32px"><div style="display:flex;gap:12px;align-items:center">${brandMark()}<div><h2 data-brand-name>${esc(branding.system_name)}</h2><p class="muted" data-brand-company>${esc(branding.company_name)}</p><p class="muted">Versão 7.0.1 · Performance e segurança</p></div></div><h1 style="margin:24px 0 8px" data-brand-login>${esc(branding.login_title)}</h1><p class="subtitle" style="margin-bottom:22px">Entre com sua conta.</p><form id="login">${field('E-mail', '<input type="email" name="email" placeholder="Seu e-mail" required autocomplete="username">')}${field('Senha', '<input type="password" name="password" required autocomplete="current-password">')}<button class="btn primary" style="width:100%;margin-top:20px" ${state.busy ? 'disabled' : ''}>${state.busy ? 'Conectando…' : 'Entrar no sistema'}</button></form>${state.loginMessage ? `<p class="notice" style="margin-top:16px">${esc(state.loginMessage)}</p>` : ''}<p class="muted" style="margin-top:20px">A sessão é encerrada após 15 minutos de inatividade.</p></section></div>`;
}
