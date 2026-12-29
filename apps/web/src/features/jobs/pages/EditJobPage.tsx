import { Page } from '@/shared/ui';
import { JobForm } from '../components/JobForm';
import { JobGate } from '../components/JobGate';
import { toFormValues } from '../jobForm';
import { useJobToEdit } from '../queries';

export function EditJobPage() {
  return (
    <JobGate useQuery={useJobToEdit}>
      {(job) => (
        <Page title="Edit job">
          <JobForm
            key={job.id}
            jobId={job.id}
            initialValues={toFormValues(job)}
            submitLabel="Save changes"
            cancelTo={`/postings/${job.id}`}
          />
        </Page>
      )}
    </JobGate>
  );
}
