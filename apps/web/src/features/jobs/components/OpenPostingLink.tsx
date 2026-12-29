import { ExternalLink } from 'lucide-react';
import { buttonStyles } from '@/shared/ui';

/** Leads to the posting on the employer's site, if its address is known. */
export function OpenPostingLink({ applyUrl }: { applyUrl: string | null }) {
  if (applyUrl === null) return null;
  return (
    <a
      href={applyUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonStyles('secondary')}
    >
      Open posting
      <ExternalLink className="size-4" aria-hidden="true" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
