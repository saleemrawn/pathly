import { jobListSchema, jobSchema, type JobInput, type JobList } from '@pathly/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getJson, isNotFound, sendDelete, sendJson } from '@/shared/api/client';

const JOBS_PATH = '/api/jobs';
const jobPath = (jobId: string) => `${JOBS_PATH}/${encodeURIComponent(jobId)}`;

const LIST_KEY = ['jobs', 'list'] as const;
export const jobKey = (jobId: string) => ['jobs', 'detail', jobId] as const;

export function useJobs() {
  return useQuery({
    queryKey: LIST_KEY,
    queryFn: ({ signal }) => getJson(JOBS_PATH, jobListSchema, signal),
  });
}

export function useJob(jobId: string) {
  return useQuery({
    queryKey: jobKey(jobId),
    queryFn: ({ signal }) => getJson(jobPath(jobId), jobSchema, signal),
  });
}

/**
 * A job to fill a form with. It is fetched each time the form opens, because saving replaces every
 * detail and an old copy would undo newer changes. After that it is left alone while the user types.
 */
export function useJobToEdit(jobId: string) {
  return useQuery({
    queryKey: ['jobs', 'edit', jobId],
    queryFn: ({ signal }) => getJson(jobPath(jobId), jobSchema, signal),
    staleTime: Infinity,
    gcTime: 0,
  });
}

/** Saves changes to a job, or adds a new one when there is no id. */
export function useSaveJob(jobId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: JobInput) =>
      jobId === undefined
        ? sendJson('POST', JOBS_PATH, input, jobSchema)
        : sendJson('PUT', jobPath(jobId), input, jobSchema),
    onSuccess: (job) => {
      queryClient.setQueryData(jobKey(job.id), job);
      // The list is not on screen now. Fetching it already means it is right when it is opened.
      void queryClient.invalidateQueries({ queryKey: LIST_KEY, refetchType: 'all' });
    },
  });
}

export function useDeleteJob(jobId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await sendDelete(jobPath(jobId)).catch((error: unknown) => {
        // Already deleted, perhaps in another tab, which is what the user wanted.
        if (!isNotFound(error)) throw error;
      });
    },
    onSuccess: () => {
      queryClient.setQueryData<JobList>(
        LIST_KEY,
        (list) => list && { jobs: list.jobs.filter(({ id }) => id !== jobId) },
      );
      void queryClient.invalidateQueries({ queryKey: LIST_KEY, refetchType: 'all' });
    },
  });
}
