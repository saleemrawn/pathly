import type { Application } from '@pathly/shared';
import { useParams } from 'react-router';
import { JobDetails, OpenPostingLink } from '@/features/jobs';
import { LinkButton, Page, QueryGate } from '@/shared/ui';
import { StatusSection } from '../components/StatusSection';
import { useApplication } from '../queries';

function ApplicationNotFound() {
  return (
    <Page title="Application not found">
      <p className="mt-2 text-ink-muted">
        It may have been removed, its job may have been deleted, or the link may be wrong.
      </p>
      <LinkButton to="/applications" className="mt-6">
        Go to Applications
      </LinkButton>
    </Page>
  );
}

function ApplicationContents({ application }: { application: Application }) {
  const { job } = application;
  return (
    <Page title={job.title}>
      <p className="mt-1 text-lg wrap-anywhere text-ink-muted">{job.company}</p>
      <StatusSection application={application} />
      <h2 className="mt-8 text-lg font-semibold">Job details</h2>
      <div className="mt-3 flex flex-wrap gap-3">
        <OpenPostingLink applyUrl={job.applyUrl} />
        <LinkButton to={`/postings/${job.id}`} variant="secondary">
          Edit or delete job
        </LinkButton>
      </div>
      <JobDetails job={job} />
    </Page>
  );
}

/** One application: where it stands, and the job it is for (SPEC.md section 3.5). */
export function ApplicationPage() {
  const { applicationId = '' } = useParams();
  return (
    <QueryGate query={useApplication(applicationId)} notFound={<ApplicationNotFound />}>
      {(application) => <ApplicationContents key={application.id} application={application} />}
    </QueryGate>
  );
}
