/**
 * Where each feature's queries are remembered. Shared, because jobs and applications show parts of
 * each other: a change to one must refresh the other.
 */
export const JOBS_KEY = ['jobs'] as const;
export const APPLICATIONS_KEY = ['applications'] as const;
