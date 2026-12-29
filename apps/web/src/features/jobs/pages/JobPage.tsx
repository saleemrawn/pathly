import { ExternalLink } from 'lucide-react';
import { buttonStyles, LinkButton, Page } from '@/shared/ui';
import { DeleteJobButton } from '../components/DeleteJobButton';
import { JobDetails } from '../components/JobDetails';
import { JobGate } from '../components/JobGate';
import { useJob } from '../queries';

export function JobPage() {
  return (
    <JobGate useQuery={useJob}>
      {(job) => (
        <Page title={job.title}>
          <p className="mt-1 text-lg wrap-anywhere text-ink-muted">{job.company}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            {job.applyUrl !== null && (
              <a
                href={job.applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonStyles()}
              >
                Open posting
                <ExternalLink className="size-4" aria-hidden="true" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            )}
            <LinkButton to={`/postings/${job.id}/edit`} variant="secondary">
              Edit
            </LinkButton>
            <DeleteJobButton job={job} />
          </div>
          <JobDetails job={job} />
        </Page>
      )}
    </JobGate>
  );
}
