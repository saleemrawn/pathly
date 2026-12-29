import type { Job } from '@pathly/shared';
import { useRef } from 'react';
import { Button, LinkButton, StageBadge } from '@/shared/ui';
import { useRecoverFocus } from '@/shared/utils/useRecoverFocus';

interface SaveJobButtonProps {
  application: Job['application'];
  onSave: () => void;
  isSaving: boolean;
}

/** Starts an application for a job. Once there is one, shows where it stands and leads to it. */
export function SaveJobButton({ application, onSave, isSaving }: SaveJobButtonProps) {
  const linkRef = useRef<HTMLAnchorElement>(null);
  useRecoverFocus(linkRef, application?.id);

  if (application === null) {
    return (
      <Button isBusy={isSaving} onClick={onSave}>
        Save job
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-3">
      <StageBadge status={application} />
      <LinkButton ref={linkRef} to={`/applications/${application.id}`}>
        Open application
      </LinkButton>
    </div>
  );
}
