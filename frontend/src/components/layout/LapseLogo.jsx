import { cn } from '@/lib/utils';

// An hourglass: time running out is what Lapse tracks.
export function LapseLogo({ className, ...props }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={cn('size-6', className)} aria-hidden {...props}>
      <rect width="24" height="24" rx="7" fill="var(--primary)" />
      <path
        d="M8 6h8M8 18h8M9 6c0 3 6 3.5 6 6s-6 3-6 6M15 6c0 3-6 3.5-6 6"
        stroke="var(--primary-foreground)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
