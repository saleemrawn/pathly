import type { JobInput } from '@pathly/shared';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { Button, LinkButton, ProblemMessage } from '@/shared/ui';
import type { JobFormValues } from '../jobForm';
import { jobFormResolver } from '../jobFormResolver';
import { useSaveJob } from '../queries';
import { useUnsavedChanges } from '../useUnsavedChanges';
import { JobFields } from './JobFields';
import { LeaveDialog } from './LeaveDialog';

interface JobFormProps {
  /** The job to change. Left out when adding one. */
  jobId?: string;
  initialValues: JobFormValues;
  submitLabel: string;
  /** Where Cancel leads. */
  cancelTo: string;
}

/** Adds or changes a job, then opens its page. */
export function JobForm({ jobId, initialValues, submitLabel, cancelTo }: JobFormProps) {
  const form = useForm<JobFormValues, unknown, JobInput>({
    defaultValues: initialValues,
    resolver: jobFormResolver,
  });
  const { isDirty, isSubmitting } = form.formState;
  const { mutateAsync, error } = useSaveJob(jobId);
  // Also while saving: leaving then would hide whether it worked.
  const { isAsking, stay, leave, finish } = useUnsavedChanges(isDirty || isSubmitting);
  const navigate = useNavigate();

  const save = form.handleSubmit(async (input) => {
    // A failure is shown below the fields, which keep what was typed.
    const job = await mutateAsync(input).catch(() => null);
    if (job === null) return;
    // Replaces the form, so that going back does not open it again.
    await finish(() => navigate(`/postings/${job.id}`, { replace: true }));
  });

  return (
    <>
      <form
        // The browser would show its own messages instead of the ones beside the fields.
        noValidate
        className="mt-6 max-w-3xl space-y-8"
        onSubmit={(event) => {
          event.preventDefault();
          if (!isSubmitting) void save(event);
        }}
      >
        <JobFields form={form} />
        <div>
          <ProblemMessage error={error} className="mb-4" />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" isBusy={isSubmitting}>
              {submitLabel}
            </Button>
            <LinkButton to={cancelTo} variant="secondary">
              Cancel
            </LinkButton>
          </div>
        </div>
      </form>
      {isAsking && <LeaveDialog isSaving={isSubmitting} onStay={stay} onLeave={leave} />}
    </>
  );
}
