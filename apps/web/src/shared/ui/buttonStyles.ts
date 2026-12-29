import { classNames } from '@/shared/utils/classNames';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';

const VARIANT_CLASSES: Readonly<Record<ButtonVariant, string>> = Object.freeze({
  primary: 'border-transparent bg-accent text-on-accent hover:opacity-90',
  secondary: 'border-control bg-surface text-ink hover:bg-line/50',
  danger: 'border-transparent bg-danger text-on-danger hover:opacity-90',
});

/** The look shared by buttons and by links that look like one. */
export function buttonStyles(variant: ButtonVariant = 'primary', className?: string): string {
  return classNames(
    'inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-4 py-2',
    'font-medium aria-disabled:cursor-default aria-disabled:opacity-70',
    VARIANT_CLASSES[variant],
    className,
  );
}
