import { z } from 'zod';

/** The space every other record belongs to: one per installation, one per visitor in the demo. */
export const workspaceSchema = z.object({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
});

export type Workspace = z.infer<typeof workspaceSchema>;
