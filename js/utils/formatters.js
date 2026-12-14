/** Formatação, escape de HTML e rótulos da interface. */


export const $ = s => document.querySelector(s);

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const now = () => new Date().toISOString();

export const date = s => new Date(s).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export const uid = () => Math.random().toString(36).slice(2, 10);

export const statuses = { pendente: 'Pendente', em_andamento: 'Em andamento', concluido: 'Concluído' };

export const kinds = { atendimento: 'Atendimento', ocorrencia: 'Ocorrência' };

export const labels = { criacao: 'Registro criado', observacao: 'Observação adicionada', status: 'Status alterado', baixa: 'Baixa realizada' };

export const eventLabel = (type, visitReport = false) => visitReport && type === 'baixa' ? 'Atendimento concluído · Relato do atendimento' : (labels[type] || type);

export const nav = [['dashboard', '▦', 'Visão geral'], ['clientes', '♙', 'Clientes'], ['atendimento', '▤', 'Atendimentos'], ['ocorrencia', '⚑', 'Ocorrências'], ['relatorios', '▥', 'Relatórios'], ['usuarios', '♧', 'Usuários']];

export const roleLabel = r => ({operacional:'Operacional',supervisor:'Supervisor',administrador:'Administrador',superadministrador:'Superadministrador'}[r] || '—');
