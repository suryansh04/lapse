import { LogOut, Moon, Settings, Sun } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router';
import { useDashboardSummary } from '@/api/dashboard';
import { useNotificationsPage } from '@/api/notifications';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { initialsOf } from '@/lib/format';
import { cn } from '@/lib/utils';
import { SidebarToggleIcon } from './icons';
import { LapseLogo } from './LapseLogo';
import { NAVIGATION_ITEMS } from './navigation';

// Adapted from the Watermelon UI Astrix dashboard sidebar (MIT licence).
const accountTriggerClassName =
  'flex w-full items-center gap-2.5 overflow-hidden rounded-xl px-1.5 py-1.5 text-left text-sm outline-hidden hover:bg-sidebar-accent focus-visible:ring-2 ring-sidebar-ring data-[state=open]:bg-sidebar-accent group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:rounded-full! group-data-[collapsible=icon]:p-0!';

function useNavigationBadges() {
  const { data: summary } = useDashboardSummary();
  const { data: notifications } = useNotificationsPage({ limit: 5 });
  return {
    needsAction: summary ? summary.statusCounts.expired + summary.statusCounts.critical : 0,
    unreadAlerts: notifications?.meta.unreadCount ?? 0,
  };
}

function NavigationItem({ item, badge }) {
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        tooltip={item.name}
        className="h-auto group-data-[collapsible=icon]:size-12! group-data-[collapsible=icon]:px-3.5! [&_svg]:size-5"
      >
        <NavLink
          to={item.href}
          end={item.href === '/'}
          onClick={() => isMobile && setOpenMobile(false)}
          className={cn(
            'group/nav flex h-12 w-full items-center gap-2.5 overflow-hidden rounded-xl px-3 py-2.5 text-muted-foreground hover:text-foreground',
            'transition-[width,padding] ease-linear',
            'aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-primary aria-[current=page]:[filter:var(--shadow-sidebar-item)]',
          )}
        >
          <item.icon className="size-5" />
          <span className="truncate text-base group-data-[collapsible=icon]:hidden">
            {item.name}
          </span>
          {badge > 0 ? (
            <span className="ml-auto rounded-md bg-foreground/10 px-1.5 py-0.5 text-xs font-medium text-foreground group-aria-[current=page]/nav:bg-primary/10 group-aria-[current=page]/nav:text-primary group-data-[collapsible=icon]:hidden">
              {badge}
            </span>
          ) : null}
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export function AppSidebar() {
  const { toggleSidebar } = useSidebar();
  const { theme, toggleTheme } = useTheme();
  const { user, logOut } = useAuth();
  const navigate = useNavigate();
  const badges = useNavigationBadges();

  return (
    <Sidebar collapsible="icon" className="border-none">
      <SidebarHeader className="h-16 flex-row items-center justify-between px-3 transition-[padding] ease-linear group-data-[collapsible=icon]:px-4.25">
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2 overflow-hidden group-data-[collapsible=icon]:hidden"
        >
          <LapseLogo />
          <span className="truncate text-xl font-semibold">Lapse</span>
        </Link>
        <Button
          variant="ghost"
          size="icon-lg"
          onClick={toggleSidebar}
          className="ml-auto text-muted-foreground group-data-[collapsible=icon]:size-12 hover:text-foreground"
        >
          <SidebarToggleIcon className="size-6" />
          <span className="sr-only">Toggle sidebar</span>
        </Button>
      </SidebarHeader>

      <SidebarContent className="overflow-x-hidden px-3 py-4 transition-[padding] ease-linear group-data-[collapsible=icon]:px-4.25">
        <SidebarMenu className="gap-3">
          {NAVIGATION_ITEMS.map((item) => (
            <NavigationItem key={item.href} item={item} badge={badges[item.badgeKey]} />
          ))}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter className="px-3 py-2 transition-[padding] ease-linear group-data-[collapsible=icon]:px-5.25">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger
                type="button"
                className={accountTriggerClassName}
                aria-label="Account menu"
              >
                <Avatar className="size-10">
                  <AvatarFallback className="bg-primary/10 font-medium text-primary">
                    {initialsOf(user?.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                  <p className="truncate text-base font-semibold">{user?.name}</p>
                  <p className="truncate text-sm text-muted-foreground">{user?.email}</p>
                </div>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="start" side="top" className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="font-normal">
                    <p className="font-medium text-foreground">{user?.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{user?.role}</p>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate('/settings')}>
                  <Settings />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={toggleTheme}>
                  {theme === 'dark' ? <Sun /> : <Moon />}
                  {theme === 'dark' ? 'Light mode' : 'Dark mode'}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={logOut}>
                  <LogOut />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
