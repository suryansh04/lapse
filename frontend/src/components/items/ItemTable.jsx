import { Link } from 'react-router';
import { DaysLeftBar } from '@/components/items/DaysLeftBar';
import { StatusBadge } from '@/components/items/StatusBadge';
import { StatusMessage } from '@/components/StatusMessage';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate } from '@/lib/format';
import { DOMAIN_ITEM_TYPES, ITEM_TYPE_LABELS } from '@/lib/itemTypes';
import { cn } from '@/lib/utils';

const LOADING_ROW_COUNT = 5;

// Fixed widths keep the columns still while rows load or the page changes.
const COLUMNS = [
  { label: 'Item', width: '32%', skeletonClassName: 'w-40' },
  { label: 'Owner', width: '18%', skeletonClassName: 'w-24' },
  { label: 'Expires', width: '14%', skeletonClassName: 'w-24' },
  { label: 'Time left', width: '20%', skeletonClassName: 'w-36' },
  { label: 'Status', width: '16%', skeletonClassName: 'w-24' },
];

function ItemCell({ item }) {
  const isDomain = DOMAIN_ITEM_TYPES.includes(item.type) && item.identifier;
  return (
    <div className="flex flex-col">
      <Link to={`/items/${item.id}`} className="font-medium hover:underline">
        {item.name}
      </Link>
      <span className={cn('text-xs text-muted-foreground', isDomain && 'font-mono')}>
        {isDomain ? item.identifier : ITEM_TYPE_LABELS[item.type]}
      </span>
    </div>
  );
}

export function ItemTable({ items, isLoading, emptyMessage }) {
  if (!isLoading && items.length === 0) return <StatusMessage title={emptyMessage} />;

  return (
    <Table className="min-w-215">
      <colgroup>
        {COLUMNS.map((column) => (
          <col key={column.label} style={{ width: column.width }} />
        ))}
      </colgroup>
      <TableHeader>
        <TableRow>
          {COLUMNS.map((column) => (
            <TableHead key={column.label}>{column.label}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {isLoading
          ? Array.from({ length: LOADING_ROW_COUNT }, (_, rowIndex) => (
              <TableRow key={rowIndex}>
                {COLUMNS.map((column) => (
                  <TableCell key={column.label}>
                    <Skeleton className={cn('h-5', column.skeletonClassName)} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          : items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <ItemCell item={item} />
                </TableCell>
                <TableCell>
                  {item.owner ? (
                    item.owner.name
                  ) : (
                    <span className="text-muted-foreground">No owner</span>
                  )}
                </TableCell>
                <TableCell className="tabular-nums">{formatDate(item.expiresAt)}</TableCell>
                <TableCell>
                  <DaysLeftBar expiresAt={item.expiresAt} status={item.status} />
                </TableCell>
                <TableCell>
                  <StatusBadge status={item.status} />
                </TableCell>
              </TableRow>
            ))}
      </TableBody>
    </Table>
  );
}
