import { Fragment } from 'react'
import { Link, useLocation } from 'react-router-dom'

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import {
  useStudentPracticeQuery,
  useStudentPracticeResultQuery,
} from '@/hooks/use-student-practices'
import { isDashboardPath } from '@/routes/paths'
import { useProfileQuery } from '@/hooks/use-profile'

const routeLabels: Record<string, string> = {
  dashboard: 'Dashboard',
  practices: 'Practices',
  'manage-students': 'Manage Students',
  'manage-practices': 'Manage Practices',
  profile: 'Profile',
}

function toTitle(segment: string) {
  return (
    routeLabels[segment] ??
    segment
      .split('-')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ')
  )
}

function getBreadcrumbs(
  pathname: string,
  practiceTitle?: string,
  resultTitle?: string,
  studentName?: string,
) {
  const takePracticeMatch = pathname.match(
    /^\/dashboard\/practices\/([^/]+)\/take$/,
  )

  if (takePracticeMatch) {
    return [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Practices', href: '/dashboard/practices' },
      { label: practiceTitle ?? 'Take practice', href: pathname },
    ]
  }

  if (/^\/dashboard\/practice-results\/[^/]+$/.test(pathname)) {
    return [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Practices', href: '/dashboard/practices' },
      { label: resultTitle ?? 'Practice result', href: pathname },
    ]
  }

  if (/^\/dashboard\/manage-students\/[^/]+$/.test(pathname)) {
    return [
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Manage Students', href: '/dashboard/manage-students' },
      { label: studentName ?? 'Student profile', href: pathname },
    ]
  }

  const segments = pathname.split('/').filter(Boolean)

  return segments.map((segment, index) => ({
    label:
      segments[index - 1] === 'manage-practices'
        ? 'Practice Detail'
        : toTitle(segment),
    href: `/${segments.slice(0, index + 1).join('/')}`,
  }))
}

export function DashboardBreadcrumbs() {
  const { pathname } = useLocation()
  const takePracticeMatch = pathname.match(
    /^\/dashboard\/practices\/([^/]+)\/take$/,
  )
  const practiceId = takePracticeMatch?.[1] ?? ''
  const resultMatch = pathname.match(/^\/dashboard\/practice-results\/([^/]+)$/)
  const attemptId = resultMatch?.[1] ?? ''
  const studentMatch = pathname.match(/^\/dashboard\/manage-students\/([^/]+)$/)
  const studentId = studentMatch?.[1] ?? ''
  const practiceQuery = useStudentPracticeQuery(
    practiceId,
    Boolean(takePracticeMatch),
  )
  const resultQuery = useStudentPracticeResultQuery(attemptId)
  const studentProfileQuery = useProfileQuery(studentId, Boolean(studentMatch))
  const breadcrumbs = getBreadcrumbs(
    pathname,
    practiceQuery.data?.title,
    resultQuery.data?.practice.title,
    studentProfileQuery.data?.identity.name,
  )

  if (breadcrumbs.length === 0) return null

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {breadcrumbs.map((item, index) => {
          const isLast = index === breadcrumbs.length - 1

          return (
            <Fragment key={item.href}>
              <BreadcrumbItem>
                {isLast ? (
                  <BreadcrumbPage>{item.label}</BreadcrumbPage>
                ) : isDashboardPath(item.href) ? (
                  <BreadcrumbLink render={<Link to={item.href} />}>
                    {item.label}
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage>{item.label}</BreadcrumbPage>
                )}
              </BreadcrumbItem>
              {!isLast ? <BreadcrumbSeparator /> : null}
            </Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
