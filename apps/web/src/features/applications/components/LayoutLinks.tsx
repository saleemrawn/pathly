import type { Layout } from '../boardView';
import { ChoiceLinks } from './ChoiceLinks';

/** Chooses between the board and the table. */
export function LayoutLinks({ layout }: { layout: Layout }) {
  const choices = [
    { to: '/applications', label: 'Board', isCurrent: layout === 'board' },
    { to: '/applications?view=table', label: 'Table', isCurrent: layout === 'table' },
  ];
  return <ChoiceLinks label="View" choices={choices} className="mt-6" />;
}
