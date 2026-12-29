import { z } from 'zod';

/** In the order an application goes through them (SPEC.md section 6.1). */
export const APPLICATION_STAGES = [
  'saved',
  'preparing',
  'applied',
  'interviewing',
  'offer',
  'accepted',
] as const;

/** Why an application ended without being accepted. */
export const CLOSE_REASONS = ['rejected', 'withdrawn', 'noResponse'] as const;

export type ApplicationStage = (typeof APPLICATION_STAGES)[number];
export type CloseReason = (typeof CLOSE_REASONS)[number];

/** Where an application stands. */
export const applicationStatusSchema = z.object({
  /** Kept when the application is closed, so that reopening returns to it. */
  stage: z.enum(APPLICATION_STAGES),
  /** Null while the application is open. */
  closedAs: z.enum(CLOSE_REASONS).nullable(),
});

export type ApplicationStatus = z.infer<typeof applicationStatusSchema>;
