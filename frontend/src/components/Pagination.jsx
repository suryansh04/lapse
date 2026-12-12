import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { pageItemsFor } from '@/lib/pagination';
import { cn } from '@/lib/utils';

export function Pagination({ page, totalPages, total, shownCount, onPageChange }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <p className="text-sm text-muted-foreground">
        Showing {shownCount} of {total} result{total === 1 ? '' : 's'}
      </p>

      <div className="flex w-full items-center justify-between md:w-auto md:justify-start md:gap-3">
        <div className="flex items-center">
          {pageItemsFor(page, totalPages).map((item, index) =>
            item === 'gap' ? (
              <span
                key={`gap-${index}`}
                className="flex size-10 items-center justify-center text-sm text-muted-foreground"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                aria-current={item === page ? 'page' : undefined}
                className={cn(
                  'flex size-10 items-center justify-center rounded-lg text-sm transition-colors',
                  item === page
                    ? 'border border-primary font-bold text-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {item}
              </button>
            ),
          )}
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon-lg"
            className="size-10"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft className="size-5" />
          </Button>
          <Button
            variant="outline"
            size="icon-lg"
            className="size-10"
            aria-label="Next page"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight className="size-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
