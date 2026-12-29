import type { ApplicationSummary } from '@pathly/shared';
import { Link } from 'react-router';
import { classNames } from '@/shared/utils/classNames';
import { filterApplications, FILTERS, writeView, type Filter, type TableView } from '../tableView';

const FILTER_LABELS: Readonly<Record<Filter, string>> = Object.freeze({
  open: 'Open',
  closed: 'Closed',
  all: 'All',
});

interface FilterLinksProps {
  view: TableView;
  applications: readonly ApplicationSummary[];
}

/** Chooses between open and closed applications, and says how many there are of each. */
export function FilterLinks({ view, applications }: FilterLinksProps) {
  return (
    <nav aria-label="Filter" className="mt-6">
      <ul className="flex flex-wrap gap-2">
        {FILTERS.map((show) => (
          <li key={show}>
            <Link
              to={writeView({ ...view, show })}
              // Back should leave the page, not step through the filters that were tried.
              replace
              aria-current={show === view.show ? 'true' : undefined}
              className={classNames(
                'inline-block rounded-lg border px-3 py-1.5 text-sm',
                show === view.show
                  ? 'border-accent bg-accent-soft font-semibold text-accent'
                  : 'border-control bg-surface font-medium hover:bg-line/50',
              )}
            >
              {FILTER_LABELS[show]} ({filterApplications(applications, show).length})
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
