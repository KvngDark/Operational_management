import { loadBranding, applyAppearance } from './branding/service.js?v=7.0.1';
import { initTheme } from './branding/theme.js?v=7.0.1';
/** Ponto de entrada da aplicação. */
import { registerActions } from './core/actions.js?v=7.0.1';
import { hidePrivate } from './services/addresses.js?v=7.0.1';
import { clearSession, resetIdle } from './services/auth.js?v=7.0.1';
import { renderLogin } from './views/layout.js?v=7.0.1';

for (const evt of ['pointerdown', 'keydown'])
    document.addEventListener(evt, resetIdle, { passive: true });

window.addEventListener('pagehide', () => {
    hidePrivate();
    clearSession();
});

initTheme(applyAppearance);
registerActions();
renderLogin();

// Aplica a identidade sem interromper ou apagar o formulário de login.
void loadBranding();
