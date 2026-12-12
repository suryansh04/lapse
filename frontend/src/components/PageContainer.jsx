import { cn } from '@/lib/utils';

export function PageContainer({ className, children }) {
  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 pt-8 pb-10 md:px-6',
        className,
      )}
    >
      {children}
    </div>
  );
}
