import { Link } from 'react-router';
import { Page } from '@/shared/ui';

export function NotFoundPage() {
  return (
    <Page title="Page not found">
      <p className="mt-2 text-ink-muted">
        This address doesn’t lead anywhere. The page may have moved, or the link may be wrong.
      </p>
      <Link
        to="/"
        className="mt-6 inline-block font-medium text-accent underline underline-offset-4"
      >
        Go to Home
      </Link>
    </Page>
  );
}
