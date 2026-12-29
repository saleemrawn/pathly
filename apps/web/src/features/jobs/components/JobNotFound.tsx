import { LinkButton, Page } from '@/shared/ui';

export function JobNotFound() {
  return (
    <Page title="Job not found">
      <p className="mt-2 text-ink-muted">It may have been deleted, or the link may be wrong.</p>
      <LinkButton to="/postings" className="mt-6">
        Go to All postings
      </LinkButton>
    </Page>
  );
}
