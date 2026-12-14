import { hasPermission, recordPermission } from './access.js?v=6.4.0';
import { canClose, canObserve } from './permissions.js?v=6.4.0';
import { assignRole, deleteRole, eligible, loadRoles, saveRole } from '../admin/roles.js?v=6.4.0';
/** Controladores de eventos da interface e submissão dos formulários. */
import { createAccount, updateAccount, canEditAccount } from '../admin/accounts.js?v=6.4.0';
import { SIZE, TEST_PREFIX } from '../config.js?v=6.4.0';
import { go, loadView, refreshList } from './navigation.js?v=6.4.0';
import { canChangeRecordStatus, canExecuteRecord, canReturnPending, isOps, isAdmin, isManagement, me } from './permissions.js?v=6.4.0';
import { state } from './state.js?v=6.4.0';
import { hidePrivate, readPrivate } from '../services/addresses.js?v=6.4.0';
import { getRows, request, rpc } from '../services/api.js?v=6.4.0';
import { acceptSession, clearSession, ensureToken, mfa, resetIdle } from '../services/auth.js?v=6.4.0';
import { exportCsv, loadProfiles, lookupClients, readClient, returnPending, saveEvent } from '../services/data.js?v=6.4.0';
import { $ } from '../utils/formatters.js?v=6.4.0';
import { render, renderLogin } from '../views/layout.js?v=6.4.0';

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
}

function handleClick(e) {
    let b = e.target.closest('[data-action]');
    if (!b || state.busy || !state.user || b.disabled)
        return;
    let [a, x, y] = b.dataset.action.split(':');
    if (!isOps() && ['new', 'edit', 'lookup', 'archive-client', 'archive-record', 'csv', 'print', 'benchmark'].includes(a))
        return;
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
            if (a.startsWith('admin-role-')) {
                if (!isAdmin()) throw Error('Sem permissão.');
                if (a === 'admin-role-assign') {
                    if (state.page !== 'usuarios' || state.detail || !eligible(admin.people.find(p=>p.id===x))) throw Error('Conta não elegível.');
                    await loadRoles(); admin.assignUser=x; admin.createUser=false; admin.editUser='';
                } else if (a === 'admin-role-unselect') admin.assignUser='';
                else {
                    if (state.page !== 'funcoes') throw Error('Página não autorizada.');
                    if (a === 'admin-role-delete') {
                        if (!confirm('Excluir esta função? O histórico de alterações será preservado.')) return;
                        await deleteRole(x); await loadRoles(); admin.roleForm=false; admin.roleEdit='';
                        state.note='Função excluída.';
                    } else if (['admin-role-new','admin-role-edit','admin-role-cancel'].includes(a)) {
                        if (a==='admin-role-edit' && !admin.roles.some(r=>r.id===x)) throw Error('Função indisponível.');
                        admin.roleForm=a!=='admin-role-cancel'; admin.roleEdit=a==='admin-role-edit'?x:'';
                        admin.roleBase='operacional'; admin.roleDraft='';
                    } else throw Error('Ação não autorizada.');
                }
                render(); return;
            }
            if (a === 'admin-client' && isAdmin()) {
                await go('admin-clientes', x);
                return;
            }
            if (a === 'admin-account-new' || a === 'admin-account-edit' || a === 'admin-account-cancel') {
                if (!(state.page === 'administradores' || (state.page === 'usuarios' && !state.detail))) throw Error('Página não autorizada.');
                if (a === 'admin-account-edit' && !canEditAccount(admin.people.find(p => p.id === x))) throw Error('Conta não autorizada.');
                admin.assignUser='';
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
                admin.createUser = false; admin.editUser = ''; admin.assignUser='';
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
                let previous = state.page === r.kind && !state.detail ? { query: state.query, supervisor: state.supervisor, from: state.from, to: state.to, status: state.status, city: state.city, cityUF: state.cityUF, cityExact: state.cityExact, offset: state.offsets.records } : null;
                await go(r.kind, x);
                state.recordReturn = previous;
            }
        }
        else if (a === 'back-record')
            await go(x, '', '', state.recordReturn);
        else if (a === 'nearby') {
            let c = state.clientMap.get(x);
            if (c?.city)
                await go(state.page, '', 'aberto', { query: '', supervisor: '', from: '', to: '', status: 'aberto', city: c.city, cityUF: c.state || '', cityExact: true, offset: 0 });
        }
        else if (a === 'client') {
            if (isOps()) await go('clientes', x);
            else if (me()?.role === 'supervisor' && state.data.records.some(r => r.client === x && r.supervisor === state.user)) await go('cliente-ficha', x);
            else throw Error('Cliente não autorizado.');
        }
        else if (a === 'return-pending') {
            const record = state.data.records.find(r => r.id === x);
            if (!canReturnPending(record))
                throw Error('Sem permissão para esta ação.');
            state.modal = { kind: 'return-pending', id: x, reason: '' };
            render();
        }
        else if (a === 'new' || a === 'edit' || a === 'close') {
            if (a === 'close' && !canClose(state.data.records.find(r => r.id === x)))
                throw Error('Sem permissão para dar baixa neste registro.');
            if (a==='new' && !hasPermission(x==='client'?'client_create':recordPermission(x,'create'))) throw Error('Sua função não permite cadastrar.');
            if (a==='edit' && !hasPermission('client_edit')) throw Error('Sua função não permite editar.');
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
            const record=state.data.records.find(r=>r.id===x);
            if (a==='archive-client' ? !hasPermission('client_archive') : (!record || !hasPermission(recordPermission(record.kind,'archive')))) throw Error('Sua função não permite remover.');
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
    if (k==='role-base' && isAdmin() && state.page==='funcoes' && !state.admin.roleEdit) {
        state.admin.roleDraft=e.target.form?.elements.name?.value || '';
        state.admin.roleBase=v==='supervisor'?'supervisor':'operacional'; render(); return;
    }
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
    if (k === 'cityUF') {
        state.cityUF = v;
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
    if (e.target.id === 'cityUF')
        state.cityUF = e.target.value;
}

function handleKeydown(e) {
    if (['query', 'city', 'cityUF'].includes(e.target.id) && e.key === 'Enter') {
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
                let { out } = await request('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email: f.email, password: f.password } });
                acceptSession(out);
                await ensureToken();
                await loadProfiles();
                await go('dashboard');
                resetIdle();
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
    if (id==='admin-role-form' && isAdmin() && state.page==='funcoes' && state.admin.roleForm) {
        const checked = new FormData(e.target).getAll('permission');
        run(async()=>{await saveRole(f,checked);state.admin.roleForm=false;state.admin.roleEdit='';await loadRoles();state.note='Função salva.';render();});return;
    }
    if (id==='admin-role-assignment' && isAdmin() && state.page==='usuarios' && !state.detail) {
        run(async()=>{await assignRole(state.admin.assignUser,String(f.role||''));state.admin.assignUser='';await loadView();state.note='Permissões atualizadas.';render();});return;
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
        state.admin.createUser = false; state.admin.editUser = ''; state.admin.assignUser='';
        state.admin.search = String(f.search || '').trim().slice(0,120);
        state.admin.offset = 0;
        run(async () => { await loadView(); render(); });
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
        if (!canObserve(record) || state.detail !== f.id) return;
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
        if (!canClose(record)) return;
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
            if (!hasPermission(state.modal.id?'client_edit':'client_create'))
                throw Error('Sem permissão.');
            if (state.modal.id && !state.clientMap.get(state.modal.id)?.name.startsWith(TEST_PREFIX))
                throw Error('Edite apenas clientes de teste.');
            let body = Object.fromEntries(['name', 'phone', 'email', 'cep', 'street', 'number', 'complement', 'district', 'city', 'state'].map(k => [k, String(f[k] || '').trim()]));
            if (!body.name.startsWith(TEST_PREFIX))
                body.name = TEST_PREFIX + body.name;
            body.email = body.email || null;
            body.complement = body.complement || null;
            body.state = body.state.toUpperCase();
            await ensureToken();
            let { out } = await request('/rest/v1/clients?select=id' + (state.modal.id ? '&id=eq.' + encodeURIComponent(state.modal.id) : ''), { method: state.modal.id ? 'PATCH' : 'POST', body, headers: { Prefer: 'return=representation' } });
            let cid = out?.[0]?.id || state.modal.id;
            if (!cid)
                throw Error('Não foi possível confirmar o cadastro.');
            await go('clientes', cid);
            state.note = 'Cliente salvo. Escolha o supervisor ao criar o atendimento.';
        }
        else {
            if (!hasPermission(recordPermission(state.modal.kind,'create'))) throw Error('Sua função não permite cadastrar.');
            let c = state.modal.choices?.find(c => c.id === f.client);
            if (!c?.name.startsWith(TEST_PREFIX))
                throw Error('Use apenas clientes de teste.');
            if (!state.data.people.some(p => p.id === f.supervisor && p.active && p.role === 'supervisor'))
                throw Error('Selecione um supervisor ativo.');
            if (!f.description.trim())
                throw Error('Informe a descrição.');
            state.summaryCache = null;
            let kind = state.modal.kind, r = await rpc('create_record', { p_client: f.client, p_supervisor: f.supervisor, p_kind: kind, p_description: f.description.trim() });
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
