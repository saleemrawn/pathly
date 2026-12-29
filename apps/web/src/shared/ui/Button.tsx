import type { ReactNode } from 'react';
import { classNames } from '@/shared/utils/classNames';

interface ButtonProps {
  children: ReactNode;
  onClick: () => void;
  /** Ignores clicks for now, but keeps the keyboard focus, which `disabled` would drop. */
  isBusy?: boolean;
  className?: string;
}

export function Button({ children, onClick, isBusy = false, className }: ButtonProps) {
  return (
    <button
      type="button"
      aria-disabled={isBusy}
      onClick={isBusy ? undefined : onClick}
      className={classNames(
        'cursor-pointer rounded-lg bg-accent px-4 py-2 font-medium text-on-accent hover:opacity-90',
        'aria-disabled:cursor-default aria-disabled:opacity-70',
        className,
      )}
    >
      {children}
    </button>
  );
}
