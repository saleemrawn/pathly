import { Plus } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { LinkButton, Logo } from '@/shared/ui';
import { classNames } from '@/shared/utils/classNames';
import { focusMain, MAIN_ID } from '@/shared/utils/focusMain';
import { NAV_ITEMS } from './navItems';

/** Moves focus to a newly opened page, so keyboard and screen reader users start at its top. */
function useFocusOnNavigation(): void {
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    focusMain();
  }, [pathname]);
}

function AddJobLink({ className }: { className?: string }) {
  return (
    <LinkButton to="/postings/new" className={className}>
      <Plus className="size-5 shrink-0" aria-hidden="true" />
      Add job
    </LinkButton>
  );
}

function MainMenu() {
  return (
    <ul className="flex justify-around md:flex-col md:gap-1">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              classNames(
                'relative flex min-w-16 flex-col items-center gap-1 rounded-lg px-3 py-2 text-xs',
                'md:flex-row md:gap-3 md:text-sm',
                // Colour alone is not enough to tell the current page: it also has a heavier
                // weight, and a bar above it on a phone.
                isActive
                  ? 'font-semibold text-accent before:absolute before:inset-x-3 before:-top-1.5 before:h-0.5 before:bg-accent md:bg-accent-soft md:before:hidden'
                  : 'font-medium text-ink-muted hover:text-ink md:hover:bg-line/50',
              )
            }
          >
            <Icon className="size-5 shrink-0" aria-hidden="true" />
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

/** The frame of every page: a sidebar on a desktop, and a bar at the bottom on a phone. */
export function AppLayout() {
  useFocusOnNavigation();

  return (
    <div className="min-h-dvh md:flex">
      <a
        href={`#${MAIN_ID}`}
        className={classNames(
          'sr-only rounded-lg bg-accent px-4 py-2 font-medium text-on-accent',
          'focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-20',
        )}
      >
        Skip to content
      </a>

      {/* Stays in view on a phone, so that a job can be added from anywhere on a page. */}
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-canvas px-5 py-3 md:hidden">
        <Logo />
        <AddJobLink />
      </header>

      <nav
        aria-label="Main"
        className={classNames(
          'fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface px-3 pt-1.5',
          'pb-[max(0.375rem,env(safe-area-inset-bottom))]',
          'md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0 md:border-t-0 md:border-r md:p-4',
        )}
      >
        <div className="hidden px-3 pt-2 pb-6 md:block">
          <Logo />
        </div>
        <div className="hidden pb-4 md:block">
          <AddJobLink className="w-full" />
        </div>
        <MainMenu />
      </nav>

      <main
        id={MAIN_ID}
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl min-w-0 px-5 pt-6 pb-28 outline-none md:px-10 md:py-10"
      >
        <Outlet />
      </main>
    </div>
  );
}
