import { Button, Page } from '@/shared/ui';

/** Shown in place of a page that broke. React Router logs the error to the browser console. */
export function ErrorPage() {
  return (
    <Page title="This page stopped working">
      <p className="mt-2 text-ink-muted">
        Reload it to try again. Your saved data is not affected.
      </p>
      <Button className="mt-6" onClick={() => window.location.reload()}>
        Reload
      </Button>
    </Page>
  );
}
