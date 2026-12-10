/** Ponto de entrada da aplicação. */
import { registerActions } from './core/actions.js';
import { hidePrivate } from './services/addresses.js';
import { clearSession, resetIdle } from './services/auth.js';
import { renderLogin } from './views/layout.js';

for (const evt of ['pointerdown', 'keydown'])
    document.addEventListener(evt, resetIdle, { passive: true });

window.addEventListener('pagehide', () => {
    hidePrivate();
    clearSession();
});

registerActions();
renderLogin();
