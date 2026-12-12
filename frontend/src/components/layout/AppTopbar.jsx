import { Plus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { CmdIcon, SearchIcon } from './icons';
import { NotificationsMenu } from './NotificationsMenu';

const SEARCH_PLACEHOLDER = 'Search items, domains, providers...';

function SearchField({ inputRef, className, onSearch, showShortcut }) {
  const [query, setQuery] = useState('');

  return (
    <form
      role="search"
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(query.trim());
      }}
    >
      <InputGroup className="h-10 flex-1 border-none bg-secondary px-3 py-1">
        <InputGroupAddon className="pl-0">
          <SearchIcon className="size-3.5 text-input-addon-foreground" />
        </InputGroupAddon>
        <InputGroupInput
          ref={inputRef}
          className="h-full p-0 px-1.5!"
          aria-label="Search items"
          placeholder={SEARCH_PLACEHOLDER}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {showShortcut && query === '' ? (
          <InputGroupAddon align="inline-end" className="pr-0 text-input-addon-foreground">
            <kbd className="flex items-center gap-1 rounded-md bg-background px-2 py-1.5 font-sans">
              <CmdIcon className="size-2.5" />
              <span className="text-sm leading-none font-medium">K</span>
            </kbd>
          </InputGroupAddon>
        ) : null}
      </InputGroup>
    </form>
  );
}

// Adapted from the Watermelon UI Astrix dashboard topbar (MIT licence).
export function AppTopbar() {
  const navigate = useNavigate();
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const searchInputRef = useRef(null);
  const mobileSearchInputRef = useRef(null);

  function searchItems(query) {
    setIsMobileSearchOpen(false);
    navigate(query ? `/items?q=${encodeURIComponent(query)}` : '/items');
  }

  function openMobileSearch() {
    setIsMobileSearchOpen(true);
    requestAnimationFrame(() => mobileSearchInputRef.current?.focus());
  }

  useEffect(() => {
    function handleKeyDown(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (window.matchMedia('(max-width: 767px)').matches) openMobileSearch();
        else searchInputRef.current?.focus();
      }
      if (event.key === 'Escape') setIsMobileSearchOpen(false);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <header className="flex h-16 items-center justify-between gap-4 border-b px-4 md:px-6 md:pr-8">
      {isMobileSearchOpen ? (
        <div className="flex w-full items-center gap-2.5 md:hidden">
          <SearchField
            inputRef={mobileSearchInputRef}
            className="flex flex-1"
            onSearch={searchItems}
          />
          <Button
            variant="outline"
            size="icon-lg"
            className="size-10"
            aria-label="Close search"
            onClick={() => setIsMobileSearchOpen(false)}
          >
            <X className="size-4.5" />
          </Button>
        </div>
      ) : (
        <>
          <div className="flex flex-1 items-center gap-2 md:max-w-105">
            <SidebarTrigger className="size-10 md:hidden [&_svg]:size-5!" />
            <SearchField
              inputRef={searchInputRef}
              className="hidden flex-1 md:flex"
              onSearch={searchItems}
              showShortcut
            />
          </div>

          <div className="flex shrink-0 items-center gap-2 md:gap-4">
            <Button
              variant="secondary"
              size="icon-lg"
              className="size-10 md:hidden"
              aria-label="Open search"
              onClick={openMobileSearch}
            >
              <SearchIcon className="size-4.5" />
            </Button>
            <NotificationsMenu />
            <Button asChild className="h-10 gap-2 pr-3.5 pl-3">
              <Link to="/items/new">
                <Plus className="size-5" />
                <span className="md:hidden">Add</span>
                <span className="hidden md:inline">Add item</span>
              </Link>
            </Button>
          </div>
        </>
      )}
    </header>
  );
}
