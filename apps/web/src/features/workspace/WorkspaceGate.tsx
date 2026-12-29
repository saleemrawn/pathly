import type { ReactNode } from 'react';
import { QueryGate } from '@/shared/ui';
import { useWorkspace } from './useWorkspace';

/** Shows its pages once the server and database answer, and explains the problem if they don't. */
export function WorkspaceGate({ children }: { children: ReactNode }) {
  return <QueryGate query={useWorkspace()}>{() => children}</QueryGate>;
}
