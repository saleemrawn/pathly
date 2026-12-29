import type { Job } from '@pathly/shared';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import { QueryGate } from '@/shared/ui';
import { JobNotFound } from './JobNotFound';

interface JobGateProps {
  useQuery: (jobId: string) => UseQueryResult<Job>;
  children: (job: Job) => ReactNode;
}

/** Fetches the job named in the address, and shows its contents once it has arrived. */
export function JobGate({ useQuery, children }: JobGateProps) {
  const { jobId = '' } = useParams();
  return (
    <QueryGate query={useQuery(jobId)} notFound={<JobNotFound />}>
      {children}
    </QueryGate>
  );
}
