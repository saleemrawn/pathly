import type { z } from 'zod';
import { AppError } from './errors.js';

/**
 * Checks what a request sent and returns the checked copy. The error names the wrong fields but
 * never repeats their contents, which can be private.
 */
export function parseBody<Schema extends z.ZodType>(
  schema: Schema,
  body: unknown,
): z.output<Schema> {
  const result = schema.safeParse(body);
  if (result.success) return result.data;

  const fields = new Set(result.error.issues.flatMap(({ path }) => path.slice(0, 1).map(String)));
  const names = fields.size > 0 ? `: ${[...fields].join(', ')}` : '';
  throw new AppError('BAD_REQUEST', `Some details are missing or wrong${names}.`);
}
