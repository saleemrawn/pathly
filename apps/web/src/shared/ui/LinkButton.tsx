import type { ReactNode, Ref } from 'react';
import { Link } from 'react-router';
import { buttonStyles, type ButtonVariant } from './buttonStyles';

interface LinkButtonProps {
  to: string;
  children: ReactNode;
  variant?: ButtonVariant;
  className?: string;
  ref?: Ref<HTMLAnchorElement>;
}

/** A link to another page of the app that looks like a button. */
export function LinkButton({ to, children, variant, className, ref }: LinkButtonProps) {
  return (
    <Link ref={ref} to={to} className={buttonStyles(variant, className)}>
      {children}
    </Link>
  );
}
