/** Painel técnico de uma instalação, sem acesso direto aos dados dos clientes. */
import { state } from '../core/state.js?v=6.3.4';
import { btn, heading, panel } from '../views/components.js?v=6.3.4';
import { peopleView } from '../admin/views.js?v=6.3.4';

const metric = (name,n) => `<div class="metric admin-stat"><span class="metrichead">${name}</span><strong>${Number(n||0).toLocaleString('pt-BR')}</strong></div>`;
export function superView() {
    if (state.page==='administradores') return peopleView(true);
    if (state.page==='configuracoes') return heading('Configurações técnicas','Gerenciamento desta instalação independente.')+panel('Informações', '<div class="panelbody"><p>Versão 6.3.4 · Supabase · implantação independente.</p><p>Personalização visual e operacional: próximas versões.</p><p>Use Segurança / MFA para proteger a conta de manutenção.</p></div>');
    const s=state.admin.summary;
    return heading('Painel do superadministrador','Administração técnica desta instalação.',btn('Administradores','go:administradores') + btn('Novo administrador','admin-account-shortcut',true)) + `<section class="dashboard-intro"><div><span class="intro-kicker">Área técnica</span><h2>Gestão da instalação</h2><p>Informações de contas e administração. Os dados operacionais não são expostos neste painel.</p></div><div class="intro-stat"><span>Versão instalada</span><strong>6.3.4</strong></div></section><div class="cards">${metric('Contas cadastradas',s.total)}${metric('Contas ativas',s.active)}${metric('Administradores ativos',s.active_administrators)}${metric('Administradores cadastrados',s.administrators)}${metric('Operacional',s.operational)}${metric('Supervisores',s.supervisors)}</div>`+panel('Acesso administrativo','<div class="panelbody"><p>Uma única conta de superadministrador por banco. Cadastre e gerencie administradores no painel, sem acessar dados de clientes.</p><p>O gerenciamento usa autorização do banco e criação de contas no servidor.</p></div>');
}
