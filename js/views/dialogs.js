/** Formulários modais. */
import { me } from '../core/permissions.js?v=7.0.3';
import { state } from '../core/state.js?v=7.0.3';
import { esc, kinds } from '../utils/formatters.js?v=7.0.3';
import { btn, field, options } from './components.js?v=7.0.3';

function scheduleInputs(modal) {
    return field('Data do atendimento *', `<input type="date" name="scheduleDate" required value="${esc(modal.scheduleDate || '')}">`)
        + field('Hora do atendimento *', `<input type="time" name="scheduleTime" required step="60" value="${esc(modal.scheduleTime || '')}">`)
        + '<p class="muted wide">Horário de Brasília.</p>';
}

export function dialogHtml() {
    if (!state.modal)
        return '';
    let inner = '', title = '';
    if (state.modal.kind === 'client') {
        let c = { ...state.clientMap.get(state.modal.id), ...state.modal.privateFields };
        title = state.modal.id ? 'Editar cliente' : 'Cadastrar cliente';
        inner = `<div class="formgrid">${[['name', 'Nome completo', true], ['phone', 'Telefone', true], ['email', 'E-mail', false], ['cep', 'CEP', true], ['street', 'Rua ou avenida', true], ['number', 'Número', true], ['complement', 'Complemento', false], ['city', 'Cidade', true], ['district', 'Bairro', true]].map(([k, l, req]) => field(l + (req ? ' *' : ''), `<input name="${k}" ${req ? 'required' : ''} type="${k === 'email' ? 'email' : 'text'}" value="${esc(c[k] || '')}">`, k === 'name' || k === 'street')).join('')}<p class="muted wide">O supervisor será escolhido ao registrar cada atendimento.</p></div>`;
    }
    else if (state.modal.kind === 'reschedule') {
        title = 'Reagendar atendimento';
        inner = '<div class="formgrid">' + scheduleInputs(state.modal) + '<p class="muted wide">A data anterior e a nova ficarão registradas no histórico.</p></div>';
    }
    else if (state.modal.kind === 'return-pending') {
        title = 'Retornar para pendente';
        inner = '<p class="subtitle" style="margin-bottom:15px">Informe por que o serviço precisa voltar para pendente. O motivo ficará registrado na linha do tempo junto à mudança de status.</p>' + field('Motivo da pendência *', `<textarea name="reason" required maxlength="2000" placeholder="Ex.: cliente ausente ou material indisponível…">${esc(state.modal.reason || '')}</textarea>`) + (state.modal.error ? `<p class="notice" role="alert">${esc(state.modal.error)}</p>` : '');
    }
    else if (state.modal.kind === 'close') {
        const record = state.data.records.find(r => r.id === state.modal.id);
        const visit = record?.kind === 'atendimento' && me()?.role === 'supervisor';
        title = visit ? 'Concluir atendimento' : 'Confirmar baixa';
        inner = visit
            ? '<p class="subtitle" style="margin-bottom:15px">Se quiser, registre o que encontrou no local, o serviço realizado ou orientações para a próxima visita. O relato ficará disponível para os responsáveis autorizados. Você também pode concluir sem preencher este campo.</p>' + field('Relato do atendimento (opcional)', `<textarea name="reason" maxlength="12000" placeholder="Ex.: equipamento instalado no quadro do corredor; levar adaptador na próxima visita…">${esc(state.modal.reason || '')}</textarea>`)
            : '<p class="subtitle" style="margin-bottom:15px">A justificativa é obrigatória. A publicação original e todos os eventos anteriores serão preservados.</p>' + field('Justificativa da conclusão *', `<textarea name="reason" required maxlength="12000" placeholder="Informe o motivo da baixa…">${esc(state.modal.reason || '')}</textarea>`);
    }
    else {
        title = 'Novo ' + kinds[state.modal.kind].toLowerCase();
        inner = `<div class="lookup">${field('Localizar cliente fictício', `<input id="lookup" value="${esc(state.modal.search || '')}" placeholder="Nome ou telefone">`)}${btn('Buscar', 'lookup')}</div><p class="muted">Até 25 clientes por busca. Digite parte do nome ou telefone.</p><div class="formgrid">${field('Cliente *', `<select required name="client" id="modal-client">${options([['', 'Selecione'], ...(state.modal.choices || []).map(c => [c.id, c.name])], state.modal.selected || '')}</select>`, true)}${field('Supervisor *', `<select required name="supervisor">${options([['', 'Selecione'], ...state.data.people.filter(p => p.role === 'supervisor' && p.active).map(p => [p.id, p.name])], state.modal.supervisor || (me().role === 'supervisor' ? state.user : ''))}</select>`, true)}${state.modal.kind === 'atendimento' ? scheduleInputs(state.modal) : ''}${field('Descrição *', `<textarea required maxlength="12000" name="description" placeholder="Descreva o registro…">${esc(state.modal.description || '')}</textarea>`, true)}</div><p class="muted">Autor, data de criação e status são registrados no banco.</p>`;
    }
    return `<div class="overlay"><section class="modal" role="dialog" aria-modal="true"><div class="heading"><h2>${title}</h2>${btn('×', 'cancel')}</div><form id="dialog-form">${inner}<div class="btns" style="margin-top:20px;justify-content:flex-end">${btn('Cancelar', 'cancel')}<button class="btn primary" type="submit">${state.modal.kind === 'close' ? title : state.modal.kind === 'return-pending' ? 'Confirmar pendência' : 'Salvar'}</button></div></form></section></div>`;
}
