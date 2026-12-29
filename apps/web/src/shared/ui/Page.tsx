import type { ReactNode } from 'react';
import { usePageTitle } from './usePageTitle';

interface PageProps {
  title: string;
  children: ReactNode;
}

/** A page's heading, which also names the browser tab. */
export function Page({ title, children }: PageProps) {
  usePageTitle(title);
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere md:text-3xl">{title}</h1>
      {children}
    </>
  );
}
