import { BriefcaseBusiness, ClipboardList, House, type LucideIcon } from 'lucide-react';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

/** The menu (SPEC.md section 3.5). A page is added when its first feature is built. */
export const NAV_ITEMS: readonly NavItem[] = Object.freeze([
  { to: '/', label: 'Home', icon: House },
  { to: '/applications', label: 'Applications', icon: ClipboardList },
  { to: '/postings', label: 'All postings', icon: BriefcaseBusiness },
]);
