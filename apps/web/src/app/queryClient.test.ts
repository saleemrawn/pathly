import { expect, test } from 'vitest';
import { ApiError } from '@/shared/api/client';
import { shouldRetry } from './queryClient';

test('tries a failed request once more', () => {
  expect(shouldRetry(0, new ApiError('UNREACHABLE'))).toBe(true);
  expect(shouldRetry(1, new ApiError('UNREACHABLE'))).toBe(false);
});

test('does not ask again for something that does not exist', () => {
  expect(shouldRetry(0, new ApiError('NOT_FOUND'))).toBe(false);
});
