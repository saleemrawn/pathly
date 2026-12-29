import type { Job } from '@pathly/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button, ConfirmDialog } from '@/shared/ui';
import { jobKey, useDeleteJob } from '../queries';

export function DeleteJobButton({ job }: { job: Job }) {
  const [isAsking, setIsAsking] = useState(false);
  const { mutate, reset, isPending, error } = useDeleteJob(job.id);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const leave = async () => {
    // Replaces this page, because the job it shows is gone.
    await navigate('/postings', { replace: true });
    // Only now: while the page is open, it would fetch the job again.
    queryClient.removeQueries({ queryKey: jobKey(job.id) });
  };
  const cancel = () => {
    setIsAsking(false);
    reset();
  };

  return (
    <>
      <Button variant="secondary" onClick={() => setIsAsking(true)}>
        Delete
      </Button>
      {isAsking && (
        <ConfirmDialog
          title="Delete this job?"
          confirmLabel="Delete job"
          cancelLabel="Keep job"
          isBusy={isPending}
          error={error}
          onCancel={cancel}
          onConfirm={() => mutate(undefined, { onSuccess: () => void leave() })}
        >
          “{job.title}” at {job.company} will disappear from Pathly
          {job.application !== null && ', together with your application and its history'}. You
          can’t undo this in the app.
        </ConfirmDialog>
      )}
    </>
  );
}
