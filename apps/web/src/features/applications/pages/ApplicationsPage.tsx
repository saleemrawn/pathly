import type { ApplicationSummary } from '@pathly/shared';
import { useNavigate, useSearchParams } from 'react-router';
import { LinkButton, Page, QueryGate } from '@/shared/ui';
import { readLayout } from '../boardView';
import { ApplicationTable } from '../components/ApplicationTable';
import { Board } from '../components/Board';
import { FilterLinks } from '../components/FilterLinks';
import { LayoutLinks } from '../components/LayoutLinks';
import { useApplications } from '../queries';
import {
  filterApplications,
  readView,
  sortApplications,
  sortBy,
  writeView,
  type Column,
} from '../tableView';

function NoApplications() {
  return (
    <section className="mt-6 max-w-2xl rounded-xl border border-line bg-surface p-6 md:p-8">
      <h2 className="text-lg font-semibold">No applications yet</h2>
      <p className="mt-1 text-ink-muted">
        Open a job that interests you and choose “Save job”. You can then follow it here, from
        preparing to the final answer.
      </p>
      <LinkButton to="/postings" className="mt-6">
        Go to All postings
      </LinkButton>
    </section>
  );
}

function SortedTable({ applications }: { applications: readonly ApplicationSummary[] }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const view = readView(params);
  const shown = sortApplications(filterApplications(applications, view.show), view);

  const sort = (column: Column) =>
    void navigate(writeView(sortBy(view, column)), { replace: true });

  return (
    <>
      <FilterLinks view={view} applications={applications} />
      {shown.length === 0 ? (
        <p className="mt-6 text-ink-muted">
          {view.show === 'open' ? 'No open applications.' : 'No closed applications.'}
        </p>
      ) : (
        <ApplicationTable applications={shown} view={view} onSort={sort} />
      )}
    </>
  );
}

function Applications({ applications }: { applications: readonly ApplicationSummary[] }) {
  const [params] = useSearchParams();
  const layout = readLayout(params);
  return (
    <>
      <LayoutLinks layout={layout} />
      {layout === 'board' ? (
        <Board applications={applications} />
      ) : (
        <SortedTable applications={applications} />
      )}
    </>
  );
}

/** Every application, on a board or in a table that can be sorted (SPEC.md section 6.1). */
export function ApplicationsPage() {
  return (
    <QueryGate query={useApplications()}>
      {({ applications }) => (
        <Page title="Applications">
          {applications.length === 0 ? (
            <NoApplications />
          ) : (
            <Applications applications={applications} />
          )}
        </Page>
      )}
    </QueryGate>
  );
}
