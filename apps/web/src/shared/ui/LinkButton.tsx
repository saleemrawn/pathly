import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { buttonStyles, type ButtonVariant } from './buttonStyles';

interface LinkButtonProps {
  to: string;
  children: ReactNode;
  variant?: ButtonVariant;
  className?: string;
}

/** A link to another page of the app that looks like a button. */
export function LinkButton({ to, children, variant, className }: LinkButtonProps) {
  return (
    <Link to={to} className={buttonStyles(variant, className)}>
      {children}
    </Link>
  );
}
