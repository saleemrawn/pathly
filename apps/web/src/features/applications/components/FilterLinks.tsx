import type { ApplicationSummary } from '@pathly/shared';
import { filterApplications, FILTERS, writeView, type Filter, type TableView } from '../tableView';
import { ChoiceLinks } from './ChoiceLinks';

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
  const choices = FILTERS.map((show) => ({
    to: writeView({ ...view, show }),
    label: `${FILTER_LABELS[show]} (${filterApplications(applications, show).length})`,
    isCurrent: show === view.show,
  }));
  return <ChoiceLinks label="Filter" choices={choices} className="mt-6" />;
}
