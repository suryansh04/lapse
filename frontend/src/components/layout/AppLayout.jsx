import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router';
import { SidebarProvider } from '@/components/ui/sidebar';
import { AppSidebar } from './AppSidebar';
import { AppTopbar } from './AppTopbar';

const SIDEBAR_WIDTHS = { '--sidebar-width': '18.125rem', '--sidebar-width-icon': '5.125rem' };

export function AppLayout() {
  const { pathname } = useLocation();
  const scrollAreaRef = useRef(null);

  // Content scrolls inside this div, so the browser won't reset it on navigation.
  useEffect(() => {
    scrollAreaRef.current?.scrollTo(0, 0);
  }, [pathname]);

  return (
    <SidebarProvider className="no-scrollbar h-svh overflow-hidden" style={SIDEBAR_WIDTHS}>
      <AppSidebar />
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="sticky top-0 z-50 w-full bg-background">
          <AppTopbar />
        </div>
        <div ref={scrollAreaRef} className="flex-1 overflow-y-auto">
          <Outlet />
        </div>
      </main>
    </SidebarProvider>
  );
}
