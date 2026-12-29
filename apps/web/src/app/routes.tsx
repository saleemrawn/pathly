import { Outlet, type RouteObject } from 'react-router';
import { HomePage } from '@/features/home';
import { WorkspaceGate } from '@/features/workspace';
import { AppLayout } from './AppLayout';
import { ErrorPage } from './ErrorPage';
import { NotFoundPage } from './NotFoundPage';

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      {
        // Inside the layout, so the menu still works when a page breaks.
        errorElement: <ErrorPage />,
        children: [
          {
            element: (
              <WorkspaceGate>
                <Outlet />
              </WorkspaceGate>
            ),
            children: [{ index: true, element: <HomePage /> }],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];
