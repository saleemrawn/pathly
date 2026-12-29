import { Page } from '@/shared/ui';
import { JobForm } from '../components/JobForm';
import { EMPTY_JOB_FORM } from '../jobForm';

export function AddJobPage() {
  return (
    <Page title="Add job">
      <p className="mt-2 text-ink-muted">
        Only the title and company are required. Leave out anything the posting doesn’t state.
      </p>
      <JobForm initialValues={EMPTY_JOB_FORM} submitLabel="Save job" cancelTo="/postings" />
    </Page>
  );
}
