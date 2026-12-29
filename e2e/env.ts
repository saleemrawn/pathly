import { fileURLToPath } from 'node:url';

export const ROOT_DIR = fileURLToPath(new URL('..', import.meta.url));

/** Not the app's own port, so tests can run beside it. */
export const E2E_PORT = 4100;
export const E2E_URL = `http://localhost:${E2E_PORT}`;
