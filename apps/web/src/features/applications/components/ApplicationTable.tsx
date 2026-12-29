import type { ApplicationSummary } from '@pathly/shared';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { Link } from 'react-router';
import { StageBadge } from '@/shared/ui';
import { classNames } from '@/shared/utils/classNames';
import { formatDate, formatDaysAgo, toLocalDate } from '@/shared/utils/dates';
import { STAGE_LABELS } from '@/shared/utils/statusLabels';
import type { Column, TableView } from '../tableView';

/** On a narrow screen, the company moves below the title and the date saved is left out. */
const WIDE_ONLY = 'hidden lg:table-cell';
const CELL = 'px-2 py-4 align-top first:pl-4 last:pr-4 sm:px-3 sm:first:pl-5 sm:last:pr-5';

interface ColumnHeading {
  column: Column;
  label: string;
  className?: string;
}

const HEADINGS: readonly ColumnHeading[] = Object.freeze([
  // Takes all the space the others can spare, or titles would break inside words on a phone.
  { column: 'job', label: 'Job', className: 'w-full lg:w-auto' },
  { column: 'company', label: 'Company', className: WIDE_ONLY },
  { column: 'stage', label: 'Stage' },
  { column: 'saved', label: 'Saved', className: WIDE_ONLY },
  { column: 'changed', label: 'Last change' },
]);

interface HeadingProps {
  label: string;
  /** Null when the table is sorted by another column. */
  direction: TableView['direction'] | null;
  onSort: () => void;
  className?: string;
}

function Heading({ label, direction, onSort, className }: HeadingProps) {
  const Arrow = direction === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th
      scope="col"
      aria-sort={direction === null ? undefined : `${direction}ending`}
      className={classNames(
        'p-0 text-sm font-medium first:pl-2 last:pr-2 sm:px-1 sm:first:pl-3 sm:last:pr-3',
        className,
      )}
    >
      <button
        type="button"
        onClick={onSort}
        className="flex w-full cursor-pointer items-center gap-1 rounded-lg px-2 py-3 text-left hover:bg-line/50"
      >
        {label}
        {/* Keeps its space when hidden, so the columns do not move. */}
        <Arrow
          className={classNames('size-4 shrink-0', direction === null && 'invisible')}
          aria-hidden="true"
        />
      </button>
    </th>
  );
}

function ApplicationRow({ application }: { application: ApplicationSummary }) {
  const { id, job, stage, closedAs, savedAt, changedAt } = application;
  return (
    <tr className="relative hover:bg-line/30">
      <th scope="row" className={classNames(CELL, 'text-left font-normal wrap-anywhere')}>
        <Link to={`/applications/${id}`} className="font-semibold after:absolute after:inset-0">
          {job.title}
        </Link>
        <span className="mt-0.5 block text-sm lg:hidden">{job.company}</span>
      </th>
      <td className={classNames(CELL, WIDE_ONLY, 'wrap-anywhere')}>{job.company}</td>
      <td className={CELL}>
        <StageBadge status={application} />{' '}
        {closedAs !== null && (
          <span className="mt-1 block text-sm text-ink-muted">in {STAGE_LABELS[stage]}</span>
        )}
      </td>
      <td className={classNames(CELL, WIDE_ONLY, 'text-sm whitespace-nowrap')}>
        {formatDate(toLocalDate(new Date(savedAt)))}
      </td>
      <td className={classNames(CELL, 'text-sm')}>
        {formatDaysAgo(toLocalDate(new Date(changedAt)))}
      </td>
    </tr>
  );
}

interface ApplicationTableProps {
  applications: readonly ApplicationSummary[];
  view: TableView;
  onSort: (column: Column) => void;
}

export function ApplicationTable({ applications, view, onSort }: ApplicationTableProps) {
  return (
    <div className="mt-4 rounded-xl border border-line bg-surface">
      <table className="w-full">
        <caption className="sr-only">Applications. The headings are buttons that sort.</caption>
        <thead className="border-b border-line text-ink-muted">
          <tr>
            {HEADINGS.map(({ column, label, className }) => (
              <Heading
                key={column}
                label={label}
                direction={view.sort === column ? view.direction : null}
                onSort={() => onSort(column)}
                className={className}
              />
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {applications.map((application) => (
            <ApplicationRow key={application.id} application={application} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
