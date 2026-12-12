import { cn } from '@/lib/utils';

export function LapseLogo({ className, ...props }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={cn('size-6', className)} aria-hidden {...props}>
      <rect width="24" height="24" rx="7" fill="var(--primary)" />
      <path
        d="M6.5 5.5h11L12 11.2zM12 12.8l5.5 5.7h-11z"
        fill="var(--primary-foreground)"
        stroke="var(--primary-foreground)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
