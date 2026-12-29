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


// Horário do atendimento independente do fuso configurado no dispositivo.
const scheduleTimeZone = 'America/Sao_Paulo';
const scheduleFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: scheduleTimeZone });
export function scheduledDate(value) {
    if (!value || !Number.isFinite(new Date(value).getTime())) return 'Não agendado';
    return scheduleFormat.format(new Date(value));
}

export function scheduleFields(value) {
    if (!value || !Number.isFinite(new Date(value).getTime())) return { scheduleDate: '', scheduleTime: '' };
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: scheduleTimeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(value)).map(({type,value}) => [type,value]));
    return { scheduleDate: parts.year + '-' + parts.month + '-' + parts.day, scheduleTime: parts.hour + ':' + parts.minute };
}

export function localSchedule(day, time) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '') || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time || ''))
        throw Error('Informe a data e a hora do atendimento.');
    const d = new Date(day + 'T' + time + ':00Z');
    if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0,16) !== day + 'T' + time || day.startsWith('0000'))
        throw Error('Informe uma data e hora válidas.');
    return day + 'T' + time + ':00';
}
