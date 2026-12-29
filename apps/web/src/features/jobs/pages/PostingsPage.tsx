import type { JobSummary } from '@pathly/shared';
import { LinkButton, Page, QueryGate } from '@/shared/ui';
import { JobRow } from '../components/JobRow';
import { useJobs } from '../queries';

function NoJobs() {
  return (
    <section className="mt-6 max-w-2xl rounded-xl border border-line bg-surface p-6 md:p-8">
      <h2 className="text-lg font-semibold">No jobs yet</h2>
      <p className="mt-1 text-ink-muted">Add one you’ve found, and it will be listed here.</p>
      <LinkButton to="/postings/new" className="mt-6">
        Add job
      </LinkButton>
    </section>
  );
}

function JobList({ jobs }: { jobs: readonly JobSummary[] }) {
  return (
    <>
      <p className="mt-1 text-ink-muted">{jobs.length === 1 ? '1 job' : `${jobs.length} jobs`}</p>
      <ul className="mt-6 divide-y divide-line rounded-xl border border-line bg-surface">
        {jobs.map((job) => (
          <JobRow key={job.id} job={job} />
        ))}
      </ul>
    </>
  );
}

/** Every job collected, newest first (SPEC.md section 3.5). */
export function PostingsPage() {
  return (
    <QueryGate query={useJobs()}>
      {({ jobs }) => (
        <Page title="All postings">{jobs.length === 0 ? <NoJobs /> : <JobList jobs={jobs} />}</Page>
      )}
    </QueryGate>
  );
}
