import type { ErrorCode } from '@pathly/shared';
import { HttpResponse } from 'msw';

const problem = (code: ErrorCode, status: number) => () =>
  HttpResponse.json({ error: { code, message: 'What the API says.' } }, { status });

/** What the API answers when there is no such thing. */
export const notFound = problem('NOT_FOUND', 404);
/** What it answers when a change is not allowed, because something changed before it. */
export const conflict = problem('CONFLICT', 409);
/** What it answers when it cannot reach its database. */
export const databaseProblem = problem('DATABASE_UNAVAILABLE', 503);
