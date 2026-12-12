import { ChevronDown, ListFilter } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SearchIcon } from '@/components/layout/icons';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { ITEM_STATUSES, ITEM_STATUS_CONFIG } from '@/lib/itemStatus';
import { ITEM_TYPE_LABELS } from '@/lib/itemTypes';
import { cn } from '@/lib/utils';

const SEARCH_DELAY_MS = 300;

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  ...ITEM_STATUSES.map((status) => ({ value: status, label: ITEM_STATUS_CONFIG[status].label })),
];
const TYPE_OPTIONS = [
  { value: '', label: 'All types' },
  ...Object.entries(ITEM_TYPE_LABELS).map(([value, label]) => ({ value, label })),
];
const OWNER_OPTIONS = [
  { value: '', label: 'Anyone' },
  { value: 'me', label: 'Mine' },
  { value: 'unowned', label: 'No owner' },
];
const SORT_OPTIONS = [
  { value: '', label: 'Soonest expiry' },
  { value: '-expiresAt', label: 'Latest expiry' },
  { value: 'name', label: 'Name' },
  { value: '-createdAt', label: 'Newest' },
];

function countFor(status, statusCounts) {
  if (!statusCounts) return undefined;
  if (status === '') return ITEM_STATUSES.reduce((sum, key) => sum + statusCounts[key], 0);
  return statusCounts[status];
}

function CountPill({ count }) {
  if (count === undefined) return null;
  return (
    <span className="rounded-md bg-background px-1.5 py-0.5 text-xs text-foreground tabular-nums">
      {count}
    </span>
  );
}

function FilterMenu({ label, value, options, onValueChange, counts, className }) {
  const selectedLabel = options.find((option) => option.value === value)?.label ?? options[0].label;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="secondary"
          className={cn('h-11 justify-between gap-2 px-3', className)}
          aria-label={`${label}: ${selectedLabel}`}
        >
          <span className="truncate">{selectedLabel}</span>
          <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuLabel>{label}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={value} onValueChange={onValueChange}>
          {options.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              {option.label}
              {counts ? (
                <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                  {counts[option.value]}
                </span>
              ) : null}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SearchInput({ query, onSearch }) {
  const [searchText, setSearchText] = useState(query);
  const [syncedQuery, setSyncedQuery] = useState(query);
  const timerRef = useRef(null);

  // The topbar search changes the URL; show its text here too. Skip when it only echoes
  // what was typed, so a trailing space is not removed mid-typing.
  if (query !== syncedQuery) {
    setSyncedQuery(query);
    if (query !== searchText.trim()) setSearchText(query);
  }

  useEffect(() => () => clearTimeout(timerRef.current), []);

  // The timer fires 300 ms later; by then a filter click may have re-rendered the page with
  // a new onSearch. The ref always holds the newest one, so that click is not undone.
  const onSearchRef = useRef(onSearch);
  useEffect(() => {
    onSearchRef.current = onSearch;
  });

  function handleChange(event) {
    const { value } = event.target;
    setSearchText(value);
    // Wait for a pause in typing, so the list is not fetched on every key.
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => onSearchRef.current(value.trim()), SEARCH_DELAY_MS);
  }

  return (
    <InputGroup className="h-11 w-full border-none bg-secondary px-3 @xl/toolbar:w-auto @xl/toolbar:min-w-60 @xl/toolbar:flex-1 @5xl/toolbar:max-w-80">
      <InputGroupAddon className="pl-0">
        <SearchIcon className="size-3.5 text-input-addon-foreground" />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        className="h-full p-0 px-1.5!"
        aria-label="Search items"
        placeholder="Search items, domains, providers..."
        value={searchText}
        onChange={handleChange}
      />
    </InputGroup>
  );
}

// The toolbar from the Watermelon Astrix "Classification Queue".
export function ItemFilters({ filters, statusCounts, onChange }) {
  const statusCountByValue = statusCounts
    ? Object.fromEntries(STATUS_OPTIONS.map(({ value }) => [value, countFor(value, statusCounts)]))
    : undefined;

  return (
    // Container queries, not viewport breakpoints: at 768px the open sidebar leaves too little
    // room for the segmented status control.
    <div className="@container/toolbar">
      <div className="flex flex-col gap-3 @xl/toolbar:flex-row @xl/toolbar:flex-wrap @xl/toolbar:items-center">
        <div className="flex items-center justify-between gap-3 @xl/toolbar:hidden">
          <span className="flex items-center gap-2 text-sm font-medium">
            <ListFilter className="size-4" aria-hidden />
            Filters
          </span>
          <FilterMenu
            label="Status"
            value={filters.status}
            options={STATUS_OPTIONS}
            counts={statusCountByValue}
            onValueChange={(status) => onChange({ status })}
          />
        </div>

        <SearchInput query={filters.q} onSearch={(q) => onChange({ q })} />

        <div
          role="group"
          aria-label="Status"
          className="hidden items-center gap-0.5 rounded-[calc(var(--radius)+0.125rem)] border bg-secondary p-0.5 @xl/toolbar:flex"
        >
          {STATUS_OPTIONS.map(({ value, label }) => {
            const isActive = filters.status === value;
            return (
              <button
                key={label}
                type="button"
                aria-pressed={isActive}
                onClick={() => onChange({ status: value })}
                className={cn(
                  'flex h-10 items-center gap-2 rounded-(--radius) px-3 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {label}
                <CountPill count={statusCountByValue?.[value]} />
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2 @md/toolbar:grid-cols-3 @xl/toolbar:ml-auto @xl/toolbar:flex">
          <FilterMenu
            label="Type"
            value={filters.type}
            options={TYPE_OPTIONS}
            onValueChange={(type) => onChange({ type })}
          />
          <FilterMenu
            label="Owner"
            value={filters.owner}
            options={OWNER_OPTIONS}
            onValueChange={(owner) => onChange({ owner })}
          />
          <FilterMenu
            label="Sort"
            className="col-span-2 @md/toolbar:col-span-1"
            value={filters.sort}
            options={SORT_OPTIONS}
            onValueChange={(sort) => onChange({ sort })}
          />
        </div>
      </div>
    </div>
  );
}
