import type { ReactNode } from 'react';
import { buttonStyles, type ButtonVariant } from './buttonStyles';

interface ButtonProps {
  children: ReactNode;
  /** Left out for a `submit` button, whose form handles it. */
  onClick?: () => void;
  type?: 'button' | 'submit';
  variant?: ButtonVariant;
  /**
   * Ignores clicks for now, but keeps the keyboard focus, which `disabled` would drop. A form must
   * also ignore being submitted, because the Enter key does that without the button.
   */
  isBusy?: boolean;
  className?: string;
}

export function Button({
  children,
  onClick,
  type = 'button',
  variant,
  isBusy = false,
  className,
}: ButtonProps) {
  return (
    <button
      type={type}
      aria-disabled={isBusy}
      onClick={isBusy ? undefined : onClick}
      className={buttonStyles(variant, className)}
    >
      {children}
    </button>
  );
}
