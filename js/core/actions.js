import { currentTheme, setThemeMode } from '../branding/theme.js?v=7.0.3';
import { loginAndLoad } from './startup.js?v=7.0.3';
import { saveBranding, loadBranding } from '../branding/service.js?v=7.0.3';
import { formBranding, previewBranding, resetBrandForm } from '../branding/views.js?v=7.0.3';
/** Controladores de eventos da interface e submissão dos formulários. */
import { createAccount, updateAccount, canEditAccount } from '../admin/accounts.js?v=7.0.3';
import { SIZE, TEST_PREFIX } from '../config.js?v=7.0.3';
import { go, loadView, refreshList } from './navigation.js?v=7.0.3';
import { canChangeRecordStatus, canExecuteRecord, canReturnPending, canScheduleRecord, isOps, isAdmin, isManagement, me } from './permissions.js?v=7.0.3';
import { state } from './state.js?v=7.0.3';
import { hidePrivate, readPrivate } from '../services/addresses.js?v=7.0.3';
import { getRows, request, rpc } from '../services/api.js?v=7.0.3';
import { clearSession, ensureToken, mfa } from '../services/auth.js?v=7.0.3';
import { exportCsv, lookupClients, readClient, returnPending, rescheduleRecord, saveEvent } from '../services/data.js?v=7.0.3';
import { $, localSchedule, scheduleFields } from '../utils/formatters.js?v=7.0.3';
import { render, renderLogin } from '../views/layout.js?v=7.0.3';

export async function run(fn) {
    if (state.busy)
        return;
    state.busy = true;
    let disabled = [...document.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)')];
    disabled.forEach(b => b.disabled = true);
    let strip = document.createElement('div');
    strip.className = 'loading-strip';
    document.body.append(strip);
    try {
        await fn();
    }
    catch (e) {
        if (state.user) {
            state.note = e.message;
            render();
        }
        else {
            state.loginMessage = e.message;
            renderLogin();
        }
    }
    finally {
        state.busy = false;
        if (!state.user)
            renderLogin();
        strip.remove();
        disabled.forEach(b => b.disabled = false);
    }
}

export function preserveDraft() {
    let form = $('#dialog-form');
    if (!form || !state.modal)
        return;
    state.modal.description = form.elements.description?.value || '';
    state.modal.supervisor = form.elements.supervisor?.value || '';
    state.modal.selected = form.elements.client?.value || '';
    state.modal.search = $('#lookup')?.value || '';
    state.modal.scheduleDate = form.elements.scheduleDate?.value || '';
    state.modal.scheduleTime = form.elements.scheduleTime?.value || '';
}

function handleClick(e) {
    if (!state.busy && isAdmin() && state.page==='configuracoes') {
        const form=e.target.closest('#branding-form');
        if(form && e.target.closest('#brand-preview-button')) { void previewBranding(form); return; }
        if(form && e.target.closest('#brand-default-button')) { void resetBrandForm(form); return; }
    }
    let b = e.target.closest('[data-action]');
    if (!b || state.busy || !state.user || b.disabled)
        return;
    let [a, x, y] = b.dataset.action.split(':');
    if (!isOps() && ['new', 'edit', 'lookup', 'archive-client', 'archive-record', 'reschedule', 'csv', 'print', 'benchmark'].includes(a))
        return;
    if (a === 'toggle-theme') {
        setThemeMode(currentTheme() === 'dark' ? 'light' : 'dark');
        return;
    }
    if (a === 'menu') {
        state.menu = !state.menu;
        render();
        return;
    }
    if (a === 'cancel') {
        state.modal = null;
        render();
        return;
    }
    if (a === 'print') {
        state.modal = null;
        render();
        window.print();
        return;
    }
    run(async () => {
        if (a.startsWith('admin-')) {
            if (!isManagement()) throw Error('Sem permissão.');
            if (a === 'admin-account-shortcut') {
                await go(isAdmin() ? 'usuarios' : 'administradores');
                state.admin.createUser = true;
                state.admin.editUser = '';
                render(); return;
            }
            const admin = state.admin;
            if (a === 'admin-client' && isAdmin()) {
                await go('admin-clientes', x);
                return;
            }
            if (a === 'admin-account-new' || a === 'admin-account-edit' || a === 'admin-account-cancel') {
                if (!(state.page === 'administradores' || (state.page === 'usuarios' && !state.detail))) throw Error('Página não autorizada.');
                if (a === 'admin-account-edit' && !canEditAccount(admin.people.find(p => p.id === x))) throw Error('Conta não autorizada.');
                admin.createUser = a === 'admin-account-new';
                admin.editUser = a === 'admin-account-edit' ? x : '';
                render(); return;
            }
            if (a === 'admin-employee'  && isAdmin()) {
                await go('usuarios', x);
                return;
            }
            if (a === 'admin-record' && isAdmin()) {
                if (!admin.records.some(r => r.id === x)) throw Error('Atendimento indisponível.');
                state.adminReturn = { page: state.page, detail: state.detail };
                state.page = 'admin-detalhe'; state.detail = x; admin.historyOffset = 0;
            } else if (a === 'admin-back' && isAdmin()) {
                const previous = state.adminReturn || { page: 'dashboard', detail: '' };
                state.page = previous.page; state.detail = previous.detail; state.adminReturn = null;
            } else if (a === 'admin-status' && isAdmin()) {
                if (!['todos','pendente','em_andamento','concluido'].includes(x)) throw Error('Filtro inválido.');
                admin.status = x === 'todos' ? '' : x; admin.offset = 0;
            } else if (a === 'admin-page') {
                if (x === 'next' && !admin.more) return;
                admin.createUser = false; admin.editUser = '';
                admin.offset = Math.max(0, admin.offset + (x === 'next' ? SIZE : -SIZE));
            } else if (a === 'admin-history' && isAdmin()) {
                if (x === 'next' && !admin.historyMore) return;
                admin.historyOffset = Math.max(0, admin.historyOffset + (x === 'next' ? SIZE : -SIZE));
            } else throw Error('Ação não autorizada.');
            await loadView(); render();
        }
        else if (a === 'mfa') {
            await mfa();
            if (state.detail) {
                await loadView();
                render();
            }
        }
        else if (a === 'go')
            await go(x);
        else if (a === 'filter')
            await go(x, '', y);
        else if (a === 'record') {
            let r = state.data.records.find(r => r.id === x);
            if (r) {
                let previous = state.page === r.kind && !state.detail ? { query: state.query, supervisor: state.supervisor, from: state.from, to: state.to, status: state.status, city: state.city, district: state.district, cityExact: state.cityExact, offset: state.offsets.records } : null;
                await go(r.kind, x);
                state.recordReturn = previous;
            }
        }
        else if (a === 'back-record')
            await go(x, '', '', state.recordReturn);
        else if (a === 'nearby') {
            let c = state.clientMap.get(x);
            if (c?.city)
                await go(state.page, '', 'aberto', { query: '', supervisor: '', from: '', to: '', status: 'aberto', city: c.city, district: '', cityExact: true, offset: 0 });
        }
        else if (a === 'client') {
            if (isOps()) await go('clientes', x);
            else if (me()?.role === 'supervisor' && state.data.records.some(r => r.client === x && r.supervisor === state.user)) await go('cliente-ficha', x);
            else throw Error('Cliente não autorizado.');
        }
        else if (a === 'reschedule') {
            const r = state.data.records.find(r => r.id === x);
            if (!canScheduleRecord(r) || state.detail !== x) throw Error('Sem permissão para reagendar este atendimento.');
            state.modal = { kind: 'reschedule', id: x, ...scheduleFields(r.scheduled) };
            render();
        }
        else if (a === 'return-pending') {
            const record = state.data.records.find(r => r.id === x);
            if (!canReturnPending(record))
                throw Error('Sem permissão para esta ação.');
            state.modal = { kind: 'return-pending', id: x, reason: '' };
            render();
        }
        else if (a === 'new' || a === 'edit' || a === 'close') {
            if (a === 'close' && !canChangeRecordStatus(state.data.records.find(r => r.id === x)))
                throw Error('Sem permissão para dar baixa neste registro.');
            state.modal = { kind: a === 'edit' ? 'client' : a === 'close' ? 'close' : x, id: a === 'new' ? y : x };
            if (a === 'edit') {
                try {
                    await readClient(x);
                    state.modal.privateFields = await readPrivate(x, 'edicao');
                }
                catch (e) {
                    state.modal = null;
                    throw e;
                }
            }
            if (a === 'new' && x !== 'client')
                await lookupClients('', y || '');
            render();
        }
        else if (a === 'archive-client' || a === 'archive-record') {
            let reason = prompt('Informe a justificativa da remoção. O histórico será preservado.');
            if (!reason?.trim())
                return;
            await rpc(a === 'archive-client' ? 'go43_archive_client' : 'go43_archive_record', { p_id: x, p_reason: reason.trim() });
            state.summaryCache = null;
            await go(a === 'archive-client' ? 'clientes' : state.page);
            state.note = 'Registro arquivado. Histórico preservado.';
            render();
        }
        else if (a === 'lookup') {
            preserveDraft();
            await lookupClients(state.modal.search, state.modal.selected);
            render();
        }
        else if (a === 'clear')
            await go(state.page);
        else if (a === 'search') {
            state.offsets = { clients: 0, records: 0, events: 0 };
            await loadView();
            render();
        }
        else if (a === 'refresh') {
            if(!(isManagement() && state.page==='configuracoes')) await loadBranding();
            hidePrivate();
            state.summaryCache = null;
            await loadView();
            render();
        }
        else if (a === 'logout') {
            try {
                await request('/auth/v1/logout', { method: 'POST' });
            }
            finally {
                clearSession();
                renderLogin();
            }
        }
        else if (a === 'prev' || a === 'next') {
            if (a === 'next' && !state.more[x])
                return;
            state.offsets[x] = Math.max(0, state.offsets[x] + (a === 'next' ? SIZE : -SIZE));
            await refreshList(x);
        }
        else if (a === 'status') {
            let r = state.data.records.find(r => r.id === x);
            if (!canChangeRecordStatus(r))
                throw Error('Sem permissão para alterar este status.');
            if (canReturnPending(r)) {
                state.modal = { kind: 'return-pending', id: x, reason: '' };
                render(); return;
            }
            await saveEvent(x, 'status', '', r.status === 'pendente' ? 'em_andamento' : 'pendente');
            state.note = 'Status atualizado.';
            render();
        }
        else if (a === 'benchmark') {
            await ensureToken();
            let samples = [];
            for (let i = 0; i < 10; i++) {
                let t = performance.now();
                await getRows('records', { select: 'id,status', order: 'id', limit: 25 });
                samples.push(performance.now() - t);
            }
            samples.sort((a, b) => a - b);
            state.bench = '10 consultas sequenciais (até 25 linhas): média ' + Math.round(samples.reduce((a, b) => a + b, 0) / 10) + ' ms · mediana ' + Math.round((samples[4] + samples[5]) / 2) + ' ms · máximo ' + Math.round(samples[9]) + ' ms. Inclui internet e API; não é teste de concorrência.';
            render();
        }
        else if (a === 'csv')
            await exportCsv();
    });
}

export function updateFilters() {
    state.offsets = { clients: 0, records: 0, events: 0 };
    return run(async () => {
        await loadView();
        render();
    });
}

function handleChange(e) {
    if (state.busy || !state.user)
        return;
    let k = e.target.id, v = e.target.value;
    if (k === 'admin-status' && isAdmin()) {
        if (!['','pendente','em_andamento','concluido'].includes(v)) return;
        state.admin.status = v; state.admin.offset = 0;
        run(async () => { await loadView(); render(); });
        return;
    }
    if (k === 'modal-client') {
        preserveDraft();
        state.modal.supervisor = '';
        render();
        return;
    }
    if (k === 'query') {
        state.query = v;
        return;
    }
    if (k === 'city') {
        state.city = v;
        state.cityExact = false;
        return;
    }
    if (k === 'district') {
        state.district = v;
        return;
    }
    if (k === 'status')
        state.status = v;
    else if (k === 'supervisor')
        state.supervisor = v;
    else if (k === 'from')
        state.from = v;
    else if (k === 'to')
        state.to = v;
    else if (k === 'type')
        state.type = v;
    else if (k === 'actor')
        state.actor = v;
    else
        return;
    clearTimeout(state.debounce);
    updateFilters();
}

function handleInput(e) {
    if (!state.user)
        return;
    if (e.target.id === 'query')
        state.query = e.target.value;
    if (e.target.id === 'city') {
        state.city = e.target.value;
        state.cityExact = false;
    }
    if (e.target.id === 'district')
        state.district = e.target.value;
}

function handleKeydown(e) {
    if (['query', 'city', 'district'].includes(e.target.id) && e.key === 'Enter') {
        e.preventDefault();
        if (!state.busy && state.user)
            updateFilters();
    }
    if (e.target.id === 'lookup' && e.key === 'Enter') {
        e.preventDefault();
        if (!state.busy && state.user)
            run(async () => {
                preserveDraft();
                await lookupClients(state.modal.search, state.modal.selected);
                render();
            });
    }
}

function handleSubmit(e) {
    e.preventDefault();
    if (state.busy)
        return;
    let f = Object.fromEntries(new FormData(e.target)), id = e.target.getAttribute('id');
    if (id === 'login') {
        run(async () => {
            state.loginMessage = '';
            try {
                await loginAndLoad(f.email, f.password);
            }
            catch (e) {
                clearSession();
                throw e;
            }
        });
        return;
    }
    if (!state.user)
        return;
    if (id === 'branding-form') {
        if(!isAdmin() || state.page!=='configuracoes') return;
        run(async()=>{ await saveBranding(await formBranding(f)); state.note='Identidade visual salva para toda a empresa.'; render(); });
        return;
    }
    if (id === 'change-password') {
        run(async () => {
            const password = String(f.password || '');
            if (password.length < 12 || new TextEncoder().encode(password).length > 72 || password !== f.confirm_password) throw Error('Confira as senhas: mínimo 12 caracteres, máximo 72 bytes.');
            await ensureToken();
            await request('/auth/v1/user', {method:'PUT', body:{password}});
            state.note = 'Senha alterada. Utilize a nova senha no próximo login.';
            render();
        });
        return;
    }
    if (['admin-create-account','admin-edit-account'].includes(id) && isManagement()) {
        if (!(state.page === 'administradores' || (state.page === 'usuarios' && !state.detail))) return;
        run(async () => {
            if (id === 'admin-create-account') {
                if (!state.admin.createUser) throw Error('Abra o formulário de cadastro.');
                await createAccount(f);
            } else await updateAccount(f);
            state.admin.createUser = false; state.admin.editUser = '';
            state.admin.offset = 0; state.admin.search = '';
            await loadView();
            state.note = id === 'admin-create-account' ? 'Conta criada com sucesso.' : 'Conta atualizada com sucesso.';
            render();
        });
        return;
    }
    if (id === 'admin-client-search' && isAdmin() && state.page === 'admin-clientes' && !state.detail) {
        state.admin.search = String(f.search || '').trim().slice(0,120);
        state.admin.offset = 0;
        run(async () => { await loadView(); render(); });
        return;
    }
    if (id === 'admin-search'  && isManagement()) {
        state.admin.createUser = false; state.admin.editUser = '';
        state.admin.search = String(f.search || '').trim().slice(0,120);
        state.admin.offset = 0;
        run(async () => { await loadView(); render(); });
        return;
    }
    if (id === 'dialog-form' && state.modal?.kind === 'reschedule') {
        const modal = state.modal;
        modal.scheduleDate = String(f.scheduleDate || '');
        modal.scheduleTime = String(f.scheduleTime || '');
        run(async () => {
            await rescheduleRecord(modal.id, modal.scheduleDate, modal.scheduleTime);
            state.modal = null;
            state.note = 'Agendamento atualizado. Alteração registrada no histórico.';
            render();
        });
        return;
    }
    if (id === 'dialog-form' && state.modal?.kind === 'return-pending') {
        const modal = state.modal;
        modal.reason = String(f.reason ?? '').trim();
        run(async () => {
            modal.error = '';
            try {
                await returnPending(modal.id, modal.reason);
            } catch (error) {
                modal.error = error.message;
                throw error;
            }
            state.modal = null;
            state.note = 'Pendência registrada. O motivo está na linha do tempo.';
            render();
        });
        return;
    }
    if (id === 'observation') {
        const record = state.data.records.find(r => r.id === f.id);
        if (!canExecuteRecord(record) || state.detail !== f.id) return;
        run(async () => {
            const body = String(f.body || '').trim();
            if (!body || body.length > 12000) throw Error('Informe uma observação (até 12000 caracteres).');
            await saveEvent(f.id, 'observacao', body);
            state.note = 'Observação registrada.';
            render();
        });
        return;
    }
    if (id === 'dialog-form' && state.modal?.kind === 'close') {
        const modal = state.modal;
        const record = state.data.records.find(r => r.id === modal.id);
        if (!canChangeRecordStatus(record)) return;
        modal.reason = String(f.reason || '').trim();
        run(async () => {
            await saveEvent(modal.id, 'baixa', modal.reason);
            state.modal = null;
            state.note = record.kind === 'atendimento' ? 'Atendimento concluído. Histórico preservado.' : 'Baixa registrada. Publicação original preservada.';
            render();
        });
        return;
    }
    if (!isOps())
        return;
    run(async () => {
        if (id !== 'dialog-form' || !state.modal)
            return;
        if (state.modal.kind === 'client') {
            state.summaryCache = null;
            if (me().role !== 'operacional')
                throw Error('Sem permissão.');
            if (state.modal.id && !state.clientMap.get(state.modal.id)?.name.startsWith(TEST_PREFIX))
                throw Error('Edite apenas clientes de teste.');
            let body = Object.fromEntries(['name', 'phone', 'email', 'cep', 'street', 'number', 'complement', 'district', 'city'].map(k => [k, String(f[k] || '').trim()]));
            if (!body.name.startsWith(TEST_PREFIX))
                body.name = TEST_PREFIX + body.name;
            body.email = body.email || null;
            body.complement = body.complement || null;
            if (!body.city || !body.district) throw Error('Informe a cidade e o bairro.');
            // Preserve legacy UF on updates; new records need a UF for the existing schema.
            if (!state.modal.id) body.state = 'RJ';
            await ensureToken();
            let { out } = await request('/rest/v1/clients?select=id' + (state.modal.id ? '&id=eq.' + encodeURIComponent(state.modal.id) : ''), { method: state.modal.id ? 'PATCH' : 'POST', body, headers: { Prefer: 'return=representation' } });
            let cid = out?.[0]?.id || state.modal.id;
            if (!cid)
                throw Error('Não foi possível confirmar o cadastro.');
            await go('clientes', cid);
            state.note = 'Cliente salvo. Escolha o supervisor ao criar o atendimento.';
        }
        else {
            Object.assign(state.modal, { selected: f.client, supervisor: f.supervisor, description: f.description, scheduleDate: f.scheduleDate, scheduleTime: f.scheduleTime });
            let c = state.modal.choices?.find(c => c.id === f.client);
            if (!c?.name.startsWith(TEST_PREFIX))
                throw Error('Use apenas clientes de teste.');
            if (!state.data.people.some(p => p.id === f.supervisor && p.active && p.role === 'supervisor'))
                throw Error('Selecione um supervisor ativo.');
            if (!f.description.trim())
                throw Error('Informe a descrição.');
            state.summaryCache = null;
            const kind = state.modal.kind;
            const scheduled = kind === 'atendimento' ? localSchedule(f.scheduleDate, f.scheduleTime) : null;
            const r = await rpc('go703_create_record', { p_client: f.client, p_supervisor: f.supervisor, p_kind: kind, p_description: f.description.trim(), p_scheduled_local: scheduled });
            await go(kind, r);
            state.note = 'Registro criado.';
        }
        state.modal = null;
        render();
    });
}

/** Registra os eventos uma única vez no ponto de entrada. */
export function registerActions(root = $('#root')) {
    root.addEventListener('click', handleClick);
    root.addEventListener('change', handleChange);
    root.addEventListener('input', handleInput);
    root.addEventListener('keydown', handleKeydown);
    root.addEventListener('submit', handleSubmit);
}
