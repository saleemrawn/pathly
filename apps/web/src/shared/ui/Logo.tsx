/** The name beside its mark: a path that winds from a starting point. */
export function Logo() {
  return (
    <p className="flex items-center gap-2 text-lg font-semibold tracking-tight">
      <svg viewBox="6 4 20 22" className="size-6 text-accent" aria-hidden="true">
        <path
          d="M9 23h9a4.5 4.5 0 0 0 0-9h-4a3.5 3.5 0 0 1 0-7h9"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.75"
          strokeLinecap="round"
        />
        <circle cx="9" cy="23" r="2.75" fill="currentColor" />
      </svg>
      Pathly
    </p>
  );
}
