import { createBrowserRouter } from 'react-router-dom'

import { RootLayout } from '@/components/layout/root-layout'
import { paths } from '@/routes/paths'
import { RouteErrorBoundary } from '@/routes/route-error-boundary'

export const router = createBrowserRouter([
  {
    path: paths.home,
    Component: RootLayout,
    ErrorBoundary: RouteErrorBoundary,
    children: [
      {
        index: true,
        lazy: {
          Component: async () =>
            (await import('@/components/landing/landing-page')).LandingPage,
        },
      },
      {
        path: paths.signIn,
        lazy: {
          Component: async () =>
            (await import('@/pages/sign-in-page')).SignInPage,
        },
      },
      {
        path: paths.signUp,
        lazy: {
          Component: async () =>
            (await import('@/pages/sign-up-page')).SignUpPage,
        },
      },
      {
        path: paths.dashboard,
        lazy: {
          Component: async () =>
            (await import('@/pages/dashboard-route')).DashboardRoute,
        },
      },
      {
        path: paths.profile,
        lazy: {
          Component: async () =>
            (await import('@/pages/profile-route')).ProfileRoute,
        },
      },
      {
        path: paths.manageStudents,
        lazy: {
          Component: async () =>
            (await import('@/pages/manage-students-route')).ManageStudentsRoute,
        },
      },
      {
        path: `${paths.manageStudents}/:studentId`,
        lazy: {
          Component: async () =>
            (await import('@/pages/student-profile-route')).StudentProfileRoute,
        },
      },
      {
        path: paths.practices,
        lazy: {
          Component: async () =>
            (await import('@/pages/student-practices-route'))
              .StudentPracticesRoute,
        },
      },
      {
        path: `${paths.practices}/:practiceId/take`,
        lazy: {
          Component: async () =>
            (await import('@/pages/take-practice-route')).TakePracticeRoute,
        },
      },
      {
        path: '/dashboard/practice-results/:attemptId',
        lazy: {
          Component: async () =>
            (await import('@/pages/practice-result-route')).PracticeResultRoute,
        },
      },
      {
        path: paths.managePractices,
        lazy: {
          Component: async () =>
            (await import('@/pages/manage-practices-route'))
              .ManagePracticesRoute,
        },
      },
      {
        path: `${paths.managePractices}/:practiceId`,
        lazy: {
          Component: async () =>
            (await import('@/pages/practice-detail/practice-detail-route'))
              .PracticeDetailRoute,
        },
      },
      {
        path: '*',
        lazy: {
          Component: async () =>
            (await import('@/pages/not-found-page')).NotFoundPage,
        },
      },
    ],
  },
])
