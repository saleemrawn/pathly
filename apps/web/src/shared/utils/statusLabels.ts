import type { ApplicationStage, CloseReason } from '@pathly/shared';

/** What the user reads for each stage of an application, and for each way it can end. */
export const STAGE_LABELS: Readonly<Record<ApplicationStage, string>> = Object.freeze({
  saved: 'Saved',
  preparing: 'Preparing',
  applied: 'Applied',
  interviewing: 'Interviewing',
  offer: 'Offer',
  accepted: 'Accepted',
});

export const CLOSE_REASON_LABELS: Readonly<Record<CloseReason, string>> = Object.freeze({
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
  noResponse: 'No response',
});
