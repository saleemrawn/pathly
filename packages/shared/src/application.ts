import { z } from 'zod';
import { APPLICATION_STAGES, applicationStatusSchema, CLOSE_REASONS } from './applicationStatus.js';
import { jobSchema, jobSummarySchema } from './job.js';

const applicationFieldsSchema = applicationStatusSchema.extend({
  id: z.uuid(),
  savedAt: z.iso.datetime(),
  /** When the stage last changed, or the application was closed or reopened. */
  changedAt: z.iso.datetime(),
});

/** An application in a list. */
export const applicationSummarySchema = applicationFieldsSchema.extend({ job: jobSummarySchema });

export type ApplicationSummary = z.infer<typeof applicationSummarySchema>;

export const applicationListSchema = z.object({ applications: z.array(applicationSummarySchema) });

export type ApplicationList = z.infer<typeof applicationListSchema>;

/** One application, as the API returns it. */
export const applicationSchema = applicationFieldsSchema.extend({
  job: jobSchema,
  /** True while it has no history but being saved. Later it can only be closed. */
  canRemove: z.boolean(),
});

export type Application = z.infer<typeof applicationSchema>;

export const saveJobInputSchema = z.object({ jobId: z.uuid() });

export type SaveJobInput = z.infer<typeof saveJobInputSchema>;

export const moveInputSchema = z.object({ stage: z.enum(APPLICATION_STAGES) });

export type MoveInput = z.infer<typeof moveInputSchema>;

export const closeInputSchema = z.object({ reason: z.enum(CLOSE_REASONS) });

export type CloseInput = z.infer<typeof closeInputSchema>;
