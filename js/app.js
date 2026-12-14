/** Ponto de entrada da aplicação. */
import { registerActions } from './core/actions.js?v=6.4.0';
import { hidePrivate } from './services/addresses.js?v=6.4.0';
import { clearSession, resetIdle } from './services/auth.js?v=6.4.0';
import { renderLogin } from './views/layout.js?v=6.4.0';

for (const evt of ['pointerdown', 'keydown'])
    document.addEventListener(evt, resetIdle, { passive: true });

window.addEventListener('pagehide', () => {
    hidePrivate();
    clearSession();
});

registerActions();
renderLogin();
