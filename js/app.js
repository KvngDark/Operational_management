import { loadBranding } from './branding/service.js?v=6.5';
/** Ponto de entrada da aplicação. */
import { registerActions } from './core/actions.js?v=6.5';
import { hidePrivate } from './services/addresses.js?v=6.5';
import { clearSession, resetIdle } from './services/auth.js?v=6.5';
import { renderLogin } from './views/layout.js?v=6.5';

for (const evt of ['pointerdown', 'keydown'])
    document.addEventListener(evt, resetIdle, { passive: true });

window.addEventListener('pagehide', () => {
    hidePrivate();
    clearSession();
});

registerActions();
renderLogin();

// Aplica a identidade sem interromper ou apagar o formulário de login.
void loadBranding();
