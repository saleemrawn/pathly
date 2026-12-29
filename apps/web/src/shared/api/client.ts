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

/** Fetches JSON and checks its shape. Every failure is an `ApiError`, except being cancelled. */
export async function getJson<Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  signal: AbortSignal,
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): Promise<z.output<Schema>> {
  const timeout = AbortSignal.timeout(timeoutMs);
  const response = await fetch(path, { signal: AbortSignal.any([signal, timeout]) }).catch(
    (cause: unknown) => {
      throw signal.aborted ? cause : new ApiError('UNREACHABLE', { cause });
    },
  );
  const body: unknown = await response.json().catch((cause: unknown) => {
    if (signal.aborted) throw cause;
    const isUnreachable = timeout.aborted || GATEWAY_STATUSES.has(response.status);
    throw new ApiError(isUnreachable ? 'UNREACHABLE' : 'UNEXPECTED', { cause });
  });

  if (!response.ok) {
    const { data } = apiErrorSchema.safeParse(body);
    throw new ApiError(data?.error.code ?? 'UNEXPECTED');
  }
  const result = schema.safeParse(body);
  if (!result.success) throw new ApiError('UNEXPECTED', { cause: result.error });
  return result.data;
}
