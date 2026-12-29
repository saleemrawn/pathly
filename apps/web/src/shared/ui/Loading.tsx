import { useEffect, useState } from 'react';
import { usePageTitle } from './usePageTitle';

/** Most loads are quicker than this, and a message would only flash. */
const MESSAGE_DELAY_MS = 300;

export function Loading() {
  usePageTitle('Loading');
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), MESSAGE_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  // Starts empty on purpose: screen readers announce text added to a status, not text already there.
  return (
    <p role="status" className="text-ink-muted">
      {isSlow && 'Loading…'}
    </p>
  );
}
