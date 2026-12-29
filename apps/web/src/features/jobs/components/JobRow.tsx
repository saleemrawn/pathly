import type { JobSummary } from '@pathly/shared';
import { Link } from 'react-router';
import { StageBadge } from '@/shared/ui';
import { formatAge, formatSalary } from '../format';
import { WORK_ARRANGEMENT_LABELS } from '../labels';

/** One job in a list. The whole row opens it, but only its title is read out as the link. */
export function JobRow({ job }: { job: JobSummary }) {
  const { id, title, company, workArrangement, locations, application } = job;
  const place = [
    workArrangement && WORK_ARRANGEMENT_LABELS[workArrangement],
    locations.length > 0 ? locations.join(' / ') : 'Location not stated',
  ].filter(Boolean);

  return (
    <li className="relative px-5 py-4 wrap-anywhere hover:bg-line/30">
      <div className="flex items-start justify-between gap-4">
        <h2 className="font-semibold">
          <Link to={`/postings/${id}`} className="after:absolute after:inset-0">
            {title}
          </Link>
        </h2>
        {application !== null && <StageBadge status={application} />}
      </div>
      <p className="mt-0.5 text-sm">{[company, ...place].join(' · ')}</p>
      <div className="mt-1 flex flex-wrap justify-between gap-x-6 text-sm text-ink-muted">
        <p>{formatSalary(job) ?? 'Salary not stated'}</p>
        <p>{formatAge(job)}</p>
      </div>
    </li>
  );
}
