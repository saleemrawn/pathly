import type { Workspace } from '@pathly/shared';
import { prisma } from '../../core/db.js';

/** A local installation has one workspace. A fixed id means there can never be two. */
const LOCAL_WORKSPACE_ID = '00000000-0000-4000-8000-000000000001';

/** Returns the workspace of this installation, and creates it the first time. */
export async function getCurrentWorkspace(): Promise<Workspace> {
  const where = { id: LOCAL_WORKSPACE_ID };
  const existing = await prisma.workspace.findUnique({ where });
  if (existing) return toWorkspace(existing);

  // Requests can arrive together: whichever is second skips the insert and reads the same row.
  await prisma.workspace.createMany({ data: where, skipDuplicates: true });
  return toWorkspace(await prisma.workspace.findUniqueOrThrow({ where }));
}

function toWorkspace({ id, createdAt }: { id: string; createdAt: Date }): Workspace {
  return { id, createdAt: createdAt.toISOString() };
}
