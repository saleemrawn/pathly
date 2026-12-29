import type { Application } from '@pathly/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { Button } from '@/shared/ui';
import { applicationKey, type useRemoveApplication } from '../queries';

interface RemoveButtonProps {
  application: Application;
  removal: ReturnType<typeof useRemoveApplication>;
  isBusy: boolean;
  /** Called when the button is used. */
  onStart: () => void;
}

/** Undoes saving a job. It asks nothing first, because the job can simply be saved again. */
export function RemoveButton({
  application: { id, job },
  removal,
  isBusy,
  onStart,
}: RemoveButtonProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const leave = async () => {
    // Replaces this page, because the application it shows is gone.
    await navigate(`/postings/${job.id}`, { replace: true });
    // Only now: while the page is open, it would fetch the application again.
    queryClient.removeQueries({ queryKey: applicationKey(id) });
  };
  const remove = () => {
    onStart();
    removal.mutate(undefined, { onSuccess: () => void leave() });
  };

  return (
    <Button variant="secondary" isBusy={isBusy} onClick={remove}>
      Remove from applications
    </Button>
  );
}
