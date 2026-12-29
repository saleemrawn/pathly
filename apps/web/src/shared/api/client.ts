import { apiErrorSchema, type ErrorCode } from '@pathly/shared';
import type { z } from 'zod';

/** The server's own error codes, plus two for when it gives no usable answer. */
export type ApiErrorCode = ErrorCode | 'UNREACHABLE' | 'UNEXPECTED';

/** Longer than the API waits for its database, so its own explanation arrives first. */
const REQUEST_TIMEOUT_MS = 15_000;

/** Sent by a server in between, such as Vite's, when Pathly's own server does not answer. */
const GATEWAY_STATUSES: ReadonlySet<number> = new Set([502, 503, 504]);

export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    options?: ErrorOptions,
  ) {
    super(`The request failed: ${code}`, options);
    this.name = 'ApiError';
  }
}

/** True when the server says there is no such thing. */
export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.code === 'NOT_FOUND';
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  /** Cancels the request, for example when the user leaves the page. */
  signal?: AbortSignal;
  timeoutMs?: number;
}

interface Answer {
  response: Response;
  /** Turns a failure to read the answer into the right error, unless the user cancelled. */
  toReadError: (cause: unknown) => unknown;
}

/** Sends a request. Every failure is an `ApiError`, except being cancelled. */
async function send(
  path: string,
  { method = 'GET', body, signal, timeoutMs = REQUEST_TIMEOUT_MS }: RequestOptions,
): Promise<Answer> {
  const timeout = AbortSignal.timeout(timeoutMs);
  const response = await fetch(path, {
    method,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    ...(body !== undefined && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  }).catch((cause: unknown) => {
    throw signal?.aborted ? cause : new ApiError('UNREACHABLE', { cause });
  });

  const toReadError = (cause: unknown) => {
    if (signal?.aborted) return cause;
    const isUnreachable = timeout.aborted || GATEWAY_STATUSES.has(response.status);
    return new ApiError(isUnreachable ? 'UNREACHABLE' : 'UNEXPECTED', { cause });
  };
  if (!response.ok) {
    const { data } = apiErrorSchema.safeParse(await readJson({ response, toReadError }));
    throw new ApiError(data?.error.code ?? 'UNEXPECTED');
  }
  return { response, toReadError };
}

function readJson({ response, toReadError }: Answer): Promise<unknown> {
  return response.json().catch((cause: unknown) => {
    throw toReadError(cause);
  });
}

async function readChecked<Schema extends z.ZodType>(
  answer: Answer,
  schema: Schema,
): Promise<z.output<Schema>> {
  const result = schema.safeParse(await readJson(answer));
  if (!result.success) throw new ApiError('UNEXPECTED', { cause: result.error });
  return result.data;
}

/** Fetches JSON and checks its shape. */
export async function getJson<Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  signal: AbortSignal,
  timeoutMs?: number,
): Promise<z.output<Schema>> {
  return readChecked(await send(path, { signal, timeoutMs }), schema);
}

/** Sends JSON to be saved, and checks the shape of the answer. */
export async function sendJson<Schema extends z.ZodType>(
  method: 'POST' | 'PUT',
  path: string,
  body: unknown,
  schema: Schema,
): Promise<z.output<Schema>> {
  return readChecked(await send(path, { method, body }), schema);
}

/** Asks for something to be deleted. */
export async function sendDelete(path: string): Promise<void> {
  await send(path, { method: 'DELETE' });
}
