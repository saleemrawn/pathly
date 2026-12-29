import type { Job } from '@pathly/shared';
import { LinkButton, Page, ProblemMessage } from '@/shared/ui';
import { DeleteJobButton } from '../components/DeleteJobButton';
import { JobDetails } from '../components/JobDetails';
import { JobGate } from '../components/JobGate';
import { OpenPostingLink } from '../components/OpenPostingLink';
import { SaveJobButton } from '../components/SaveJobButton';
import { useJob, useStartApplication } from '../queries';

function JobContents({ job }: { job: Job }) {
  const { mutate, isPending, error } = useStartApplication(job.id);

  return (
    <Page title={job.title}>
      <p className="mt-1 text-lg wrap-anywhere text-ink-muted">{job.company}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <SaveJobButton application={job.application} isSaving={isPending} onSave={() => mutate()} />
        <OpenPostingLink applyUrl={job.applyUrl} />
        <LinkButton to={`/postings/${job.id}/edit`} variant="secondary">
          Edit
        </LinkButton>
        <DeleteJobButton job={job} />
      </div>
      <ProblemMessage error={error} className="mt-4" />
      <JobDetails job={job} />
    </Page>
  );
}

export function JobPage() {
  return <JobGate useQuery={useJob}>{(job) => <JobContents key={job.id} job={job} />}</JobGate>;
}
