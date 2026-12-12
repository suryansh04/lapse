import { createBrowserRouter } from 'react-router';
import { RequireAuth } from '@/components/layout/RequireAuth';

// Each page is a separate file in the build, downloaded the first time it is opened,
// so the login page does not wait for the code of every other page.
const page = (load, exportName) => async () => ({ Component: (await load())[exportName] });

export const router = createBrowserRouter([
  { path: '/login', lazy: page(() => import('@/pages/LoginPage'), 'LoginPage') },
  {
    element: <RequireAuth />,
    children: [
      {
        lazy: page(() => import('@/components/layout/AppLayout'), 'AppLayout'),
        children: [
          { index: true, lazy: page(() => import('@/pages/DashboardPage'), 'DashboardPage') },
          { path: 'items', lazy: page(() => import('@/pages/ItemsPage'), 'ItemsPage') },
          { path: 'items/new', lazy: page(() => import('@/pages/NewItemPage'), 'NewItemPage') },
          {
            path: 'items/:itemId',
            lazy: page(() => import('@/pages/ItemDetailPage'), 'ItemDetailPage'),
          },
          {
            path: 'items/:itemId/edit',
            lazy: page(() => import('@/pages/EditItemPage'), 'EditItemPage'),
          },
          { path: 'alerts', lazy: page(() => import('@/pages/AlertsPage'), 'AlertsPage') },
          { path: 'team', lazy: page(() => import('@/pages/TeamPage'), 'TeamPage') },
          { path: 'settings', lazy: page(() => import('@/pages/SettingsPage'), 'SettingsPage') },
          { path: '*', lazy: page(() => import('@/pages/NotFoundPage'), 'NotFoundPage') },
        ],
      },
    ],
  },
]);
