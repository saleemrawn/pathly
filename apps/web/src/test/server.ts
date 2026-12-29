import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

export const WORKSPACE_PATH = '*/api/workspace';

const WORKSPACE = {
  id: '0190a5c0-0000-7000-8000-000000000001',
  createdAt: '2026-12-29T10:00:00.000Z',
};

/** The API that component tests talk to. By default everything works. */
export const server = setupServer(http.get(WORKSPACE_PATH, () => HttpResponse.json(WORKSPACE)));

/** Makes the API answer as it does when it cannot reach its database. */
export function breakDatabase(): void {
  server.use(
    http.get(WORKSPACE_PATH, () =>
      HttpResponse.json(
        { error: { code: 'DATABASE_UNAVAILABLE', message: 'The database is unavailable.' } },
        { status: 503 },
      ),
    ),
  );
}
