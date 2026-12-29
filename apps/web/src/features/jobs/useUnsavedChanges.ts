import { useEffect, useRef } from 'react';
import { useBlocker } from 'react-router';

/**
 * Stops the user from leaving a page while it has unsaved changes. The page must ask what to do
 * while `isAsking` is true, and call `finish` once the changes are saved.
 */
export function useUnsavedChanges(hasChanges: boolean) {
  const canLeave = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasChanges && !canLeave.current && currentLocation.pathname !== nextLocation.pathname,
  );

  // Saving takes a while, so `finish` needs the state at its end, not from when it was started.
  const latestBlocker = useRef(blocker);
  useEffect(() => {
    latestBlocker.current = blocker;
  }, [blocker]);

  // Closing the tab or reloading: the browser asks, in its own words.
  useEffect(() => {
    if (!hasChanges) return;
    const askFirst = (event: BeforeUnloadEvent) => {
      if (!canLeave.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', askFirst);
    return () => window.removeEventListener('beforeunload', askFirst);
  }, [hasChanges]);

  return {
    isAsking: blocker.state === 'blocked',
    stay: () => blocker.reset?.(),
    leave: () => blocker.proceed?.(),
    /** Goes where the user already tried to go, or else does `goOn`. */
    finish: async (goOn: () => void | Promise<void>) => {
      canLeave.current = true;
      if (latestBlocker.current.state === 'blocked') latestBlocker.current.proceed();
      else await goOn();
    },
  };
}
