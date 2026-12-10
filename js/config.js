/** Configurações públicas e limites da aplicação. Nunca coloque chaves secretas neste arquivo. */

export const URL_DB = 'https://bxjvuhejboqxhrsaufft.supabase.co';

export const PUBLIC_KEY = 'sb_publishable_Tl5S7k0K_ObveC4nc85Mdw_9TC_TH6N';

export const SIZE = 25;

export const SUMMARY_TTL = 15000;

export const IDLE_MS = 15 * 60 * 1000;

// Prefixo obrigatório enquanto a aplicação estiver em homologação.
export const TEST_PREFIX = '[TESTE GO] ';

// Tempo máximo de espera de uma requisição HTTP.
export const REQUEST_TIMEOUT_MS = 15000;
