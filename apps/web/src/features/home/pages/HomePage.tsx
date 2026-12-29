import { BellRing, CalendarDays, Hourglass, type LucideIcon } from 'lucide-react';
import { Page } from '@/shared/ui';

interface UpcomingSection {
  title: string;
  description: string;
  icon: LucideIcon;
}

/** What the page will list once there are reminders (SPEC.md sections 3.4 and 6.2). */
const UPCOMING_SECTIONS: readonly UpcomingSection[] = Object.freeze([
  {
    title: 'Follow-ups due',
    description: 'People to write to, and when',
    icon: BellRing,
  },
  {
    title: 'Interviews coming up',
    description: 'What’s next, and how to prepare',
    icon: CalendarDays,
  },
  {
    title: 'Quiet applications',
    description: 'Ones you haven’t heard back about in a while',
    icon: Hourglass,
  },
]);

export function HomePage() {
  return (
    <Page title="Home">
      <section className="mt-6 max-w-2xl rounded-xl border border-line bg-surface p-6 md:p-8">
        <h2 className="text-lg font-semibold">Nothing to show yet</h2>
        <p className="mt-1 text-ink-muted">
          A later version of Pathly will list what needs your attention here:
        </p>
        <ul className="mt-6 space-y-5">
          {UPCOMING_SECTIONS.map(({ title, description, icon: Icon }) => (
            <li key={title} className="flex gap-4">
              <Icon className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden="true" />
              <div>
                <p className="font-medium">{title}</p>
                <p className="text-sm text-ink-muted">{description}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </Page>
  );
}
