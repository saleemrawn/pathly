import { ApiError } from './client';

export interface Problem {
  title: string;
  advice: string;
}

/** Explains a failed request, and what to do about it. */
export function describeProblem(error: Error): Problem {
  const code = error instanceof ApiError ? error.code : 'UNEXPECTED';
  switch (code) {
    case 'UNREACHABLE':
      return {
        title: 'Pathly can’t reach its server',
        advice: 'Check that Pathly is still running on this computer, then try again.',
      };
    case 'DATABASE_UNAVAILABLE':
      return {
        title: 'Pathly can’t reach its database',
        advice: 'It may still be starting. Wait a few seconds, then try again.',
      };
    case 'NOT_FOUND':
      return {
        title: 'This no longer exists',
        advice: 'It may have been deleted in another tab.',
      };
    case 'CONFLICT':
      return {
        title: 'This changed in the meantime',
        advice: 'It may have been changed in another tab. Check how it stands now, then try again.',
      };
    default:
      return {
        title: 'Something went wrong',
        advice: 'Try again. If it keeps happening, restart Pathly.',
      };
  }
}
