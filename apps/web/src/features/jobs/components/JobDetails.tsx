import type { Job } from '@pathly/shared';
import { formatDate, toLocalDate } from '@/shared/utils/dates';
import { formatSalary } from '../format';
import {
  EMPLOYMENT_TYPE_LABELS,
  EXPERIENCE_LEVEL_LABELS,
  WORK_ARRANGEMENT_LABELS,
} from '../labels';

/** Each detail with its value, or null when the posting does not state it. */
function describeJob(job: Job): ReadonlyArray<readonly [name: string, value: string | null]> {
  return [
    ['Arrangement', job.workArrangement && WORK_ARRANGEMENT_LABELS[job.workArrangement]],
    ['Locations', job.locations.join('\n') || null],
    ['Remote from', job.remoteEligibility.join('\n') || null],
    ['Salary', formatSalary(job)],
    ['Employment', job.employmentType && EMPLOYMENT_TYPE_LABELS[job.employmentType]],
    ['Experience level', job.experienceLevel && EXPERIENCE_LEVEL_LABELS[job.experienceLevel]],
    ['Posted', job.postedOn && formatDate(job.postedOn)],
    ['Added', formatDate(toLocalDate(new Date(job.createdAt)))],
  ];
}

/** Everything known about a job. Gaps are shown, because they matter when choosing jobs. */
export function JobDetails({ job }: { job: Job }) {
  return (
    <>
      <dl className="mt-6 grid gap-x-8 gap-y-5 rounded-xl border border-line bg-surface p-6 sm:grid-cols-2">
        {describeJob(job).map(([name, value]) => (
          <div key={name} className="min-w-0">
            <dt className="text-sm text-ink-muted">{name}</dt>
            <dd className="mt-0.5 font-medium wrap-anywhere whitespace-pre-line">
              {value ?? <span className="font-normal text-ink-muted">Not stated</span>}
            </dd>
          </div>
        ))}
      </dl>
      <h2 className="mt-8 text-lg font-semibold">Description</h2>
      {job.description === null ? (
        <p className="mt-2 text-ink-muted">No description was added.</p>
      ) : (
        <p className="mt-2 max-w-prose wrap-anywhere whitespace-pre-wrap">{job.description}</p>
      )}
    </>
  );
}
