import {
  ActivityIcon,
  ArrowRightIcon,
  BookOpenCheckIcon,
  LockKeyholeIcon,
  TargetIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from 'recharts'

import type { ProfileResponse } from '@/components/dashboard/profile/profile-actions'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { useProfileQuery } from '@/hooks/use-profile'
import { usePracticeAccessQuery } from '@/hooks/use-practice-access'
import { DocumentTitle } from '@/lib/document-title'
import { paths } from '@/routes/paths'

const studentChartConfig = {
  accuracy: { label: 'Accuracy', color: 'var(--chart-1)' },
} satisfies ChartConfig

const teacherChartConfig = {
  attempts: { label: 'Attempts', color: 'var(--chart-1)' },
  averageAccuracy: { label: 'Accuracy', color: 'var(--chart-2)' },
} satisfies ChartConfig

function formatDate(value: number) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
  }).format(new Date(value))
}

function formatMonth(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    year: '2-digit',
  }).format(new Date(`${value}-01T00:00:00`))
}

function DashboardStat({
  icon: Icon,
  label,
  value,
  note,
}: {
  icon: LucideIcon
  label: string
  value: string
  note: string
}) {
  return (
    <Card size="sm" className="shadow-sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
        <CardAction>
          <Icon className="text-muted-foreground size-4" aria-hidden="true" />
        </CardAction>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground text-xs">{note}</p>
      </CardContent>
    </Card>
  )
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-5 p-4 lg:p-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-52 rounded-xl" />
          <Skeleton className="h-4 w-72 max-w-full rounded-xl" />
        </div>
        <Skeleton className="h-8 w-28 rounded-2xl" />
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
        <Skeleton className="h-96 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    </div>
  )
}

function NoDashboardActivity({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <Empty className="h-72">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ActivityIcon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

function PracticeAccessRequired({
  isChecking,
  onCheckAgain,
}: {
  isChecking: boolean
  onCheckAgain: () => void
}) {
  return (
    <div className="p-4 lg:p-6">
      <Empty className="min-h-96 border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <LockKeyholeIcon />
          </EmptyMedia>
          <EmptyTitle>Practice access is not enabled yet</EmptyTitle>
          <EmptyDescription className="max-w-md">
            You don’t currently have permission to access practice resources.
            Ask your teacher to enable practice access for your account.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            disabled={isChecking}
            variant="outline"
            onClick={onCheckAgain}
          >
            Check access again
          </Button>
        </EmptyContent>
      </Empty>
    </div>
  )
}

function StudentDashboard({
  profile,
}: {
  profile: Extract<ProfileResponse, { kind: 'student' }>
}) {
  const recentResults = profile.recentResults.slice(0, 4)

  return (
    <div className="flex flex-col gap-5 p-4 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-xl font-medium tracking-normal">
            Welcome back, {profile.identity.name}
          </h1>
          <p className="text-muted-foreground max-w-2xl text-sm">
            See your progress, then continue with the next practice.
          </p>
        </div>
        <Button nativeButton={false} render={<Link to={paths.practices} />}>
          Browse practices
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
      </div>

      <section
        className="grid gap-3 md:grid-cols-3"
        aria-label="Learning summary"
      >
        <DashboardStat
          icon={TargetIcon}
          label="Average accuracy"
          value={
            profile.summary.averageAccuracy === null
              ? '—'
              : `${profile.summary.averageAccuracy}%`
          }
          note="Latest result from each practice"
        />
        <DashboardStat
          icon={BookOpenCheckIcon}
          label="Practices completed"
          value={String(profile.summary.completedPractices)}
          note={`${profile.summary.totalAttempts} total attempts`}
        />
        <DashboardStat
          icon={ActivityIcon}
          label="Best estimated band"
          value={String(profile.summary.bestEstimatedBand ?? '—')}
          note={`${profile.summary.activeAttempts} active attempt${profile.summary.activeAttempts === 1 ? '' : 's'}`}
        />
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Accuracy journey</CardTitle>
            <CardDescription>
              Your latest graded attempts in completion order
            </CardDescription>
          </CardHeader>
          <CardContent>
            {profile.accuracyTrend.length ? (
              <ChartContainer
                config={studentChartConfig}
                className="h-72 w-full"
                aria-label="Accuracy across recent practice attempts"
              >
                <AreaChart
                  accessibilityLayer
                  data={profile.accuracyTrend}
                  margin={{ left: 0, right: 8 }}
                >
                  <defs>
                    <linearGradient
                      id="student-accuracy-fill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="var(--color-accuracy)"
                        stopOpacity={0.35}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--color-accuracy)"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="completedAt"
                    tickFormatter={formatDate}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={28}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tickFormatter={(value) => `${value}%`}
                    tickLine={false}
                    axisLine={false}
                    width={36}
                  />
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        labelFormatter={(_, payload) =>
                          payload[0]?.payload.title ?? ''
                        }
                      />
                    }
                  />
                  <Area
                    dataKey="accuracy"
                    type="monotone"
                    fill="url(#student-accuracy-fill)"
                    stroke="var(--color-accuracy)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ChartContainer>
            ) : (
              <NoDashboardActivity
                title="Your progress starts here"
                description="Complete a graded practice to see your accuracy trend."
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent results</CardTitle>
            <CardDescription>Your four latest attempts</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {recentResults.length ? (
              recentResults.map((result, index) => (
                <div key={result.attemptId} className="flex flex-col gap-3">
                  {index > 0 ? <Separator /> : null}
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      {result.graded ? (
                        <Link
                          to={paths.practiceResult(result.attemptId)}
                          className="truncate font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                          {result.title}
                        </Link>
                      ) : (
                        <p className="truncate font-medium">{result.title}</p>
                      )}
                      <p className="text-muted-foreground mt-1 text-xs">
                        {formatDate(result.completedAt)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-medium tabular-nums">
                        {result.accuracy === null ? '—' : `${result.accuracy}%`}
                      </p>
                      <Badge variant="outline" className="mt-1 capitalize">
                        {result.skill}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <NoDashboardActivity
                title="No results yet"
                description="Choose a practice to record your first result."
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function TeacherDashboard({
  profile,
}: {
  profile: Extract<ProfileResponse, { kind: 'teacher' }>
}) {
  const recentPractices = profile.recentPractices.slice(0, 4)

  return (
    <div className="flex flex-col gap-5 p-4 lg:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-xl font-medium tracking-normal">
            Teaching overview
          </h1>
          <p className="text-muted-foreground max-w-2xl text-sm">
            Track participation and open the practices that need attention.
          </p>
        </div>
        <Button
          nativeButton={false}
          render={<Link to={paths.managePractices} />}
        >
          Manage practices
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
      </div>

      <section
        className="grid gap-3 md:grid-cols-3"
        aria-label="Teaching summary"
      >
        <DashboardStat
          icon={UsersIcon}
          label="Students reached"
          value={String(profile.summary.studentsReached)}
          note="Across your practices"
        />
        <DashboardStat
          icon={BookOpenCheckIcon}
          label="Published practices"
          value={String(profile.summary.publishedPractices)}
          note={`${profile.summary.createdPractices} created in total`}
        />
        <DashboardStat
          icon={ActivityIcon}
          label="Total attempts"
          value={String(profile.summary.totalAttempts)}
          note={
            profile.summary.averageAccuracy === null
              ? 'No graded results yet'
              : `${profile.summary.averageAccuracy}% average accuracy`
          }
        />
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Participation and performance</CardTitle>
            <CardDescription>
              Attempt volume and average accuracy by month
            </CardDescription>
          </CardHeader>
          <CardContent>
            {profile.trend.length ? (
              <ChartContainer
                config={teacherChartConfig}
                className="h-72 w-full"
                aria-label="Student attempts and average accuracy by month"
              >
                <ComposedChart
                  accessibilityLayer
                  data={profile.trend}
                  margin={{ left: 0, right: 0 }}
                >
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="bucket"
                    tickFormatter={formatMonth}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    yAxisId="attempts"
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    width={28}
                  />
                  <YAxis
                    yAxisId="accuracy"
                    orientation="right"
                    domain={[0, 100]}
                    tickFormatter={(value) => `${value}%`}
                    tickLine={false}
                    axisLine={false}
                    width={36}
                  />
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        labelFormatter={(value) => formatMonth(String(value))}
                      />
                    }
                  />
                  <Bar
                    yAxisId="attempts"
                    dataKey="attempts"
                    fill="var(--color-attempts)"
                    radius={[4, 4, 0, 0]}
                  />
                  <Line
                    yAxisId="accuracy"
                    dataKey="averageAccuracy"
                    stroke="var(--color-averageAccuracy)"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                </ComposedChart>
              </ChartContainer>
            ) : (
              <NoDashboardActivity
                title="No teaching activity yet"
                description="Publish a practice to begin tracking student participation."
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent practices</CardTitle>
            <CardDescription>
              Open a practice to review its data
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {recentPractices.length ? (
              recentPractices.map((practice, index) => (
                <div key={practice.id} className="flex flex-col gap-3">
                  {index > 0 ? <Separator /> : null}
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        to={`${paths.practiceDetail(practice.id)}?tab=analytics`}
                        className="block truncate font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        {practice.title}
                      </Link>
                      <p className="text-muted-foreground mt-1 text-xs">
                        {practice.studentCount} student
                        {practice.studentCount === 1 ? '' : 's'} ·{' '}
                        {practice.attemptCount} attempt
                        {practice.attemptCount === 1 ? '' : 's'}
                      </p>
                    </div>
                    <Badge
                      variant={
                        practice.status === 'published' ? 'default' : 'outline'
                      }
                      className="shrink-0 capitalize"
                    >
                      {practice.status}
                    </Badge>
                  </div>
                </div>
              ))
            ) : (
              <NoDashboardActivity
                title="No practices yet"
                description="Create a practice to start teaching and tracking results."
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export function DashboardPage() {
  const practiceAccessQuery = usePracticeAccessQuery()
  const profileQuery = useProfileQuery(
    undefined,
    practiceAccessQuery.data?.allowed === true,
  )

  if (
    practiceAccessQuery.isPending ||
    (practiceAccessQuery.data?.allowed && profileQuery.isPending)
  ) {
    return (
      <>
        <DocumentTitle title="Dashboard" />
        <DashboardSkeleton />
      </>
    )
  }

  if (practiceAccessQuery.data && !practiceAccessQuery.data.allowed) {
    return (
      <>
        <DocumentTitle title="Practice access required" />
        <PracticeAccessRequired
          isChecking={practiceAccessQuery.isRefetching}
          onCheckAgain={() => void practiceAccessQuery.refetch()}
        />
      </>
    )
  }

  if (
    practiceAccessQuery.isError ||
    !practiceAccessQuery.data ||
    !profileQuery.data ||
    profileQuery.isError
  ) {
    return (
      <>
        <DocumentTitle title="Dashboard unavailable" />
        <div className="p-4 lg:p-6">
          <Empty className="min-h-96 border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ActivityIcon />
              </EmptyMedia>
              <EmptyTitle>Dashboard unavailable</EmptyTitle>
              <EmptyDescription>
                Your dashboard data could not be loaded. Try again to reconnect.
              </EmptyDescription>
            </EmptyHeader>
            <Button
              variant="outline"
              onClick={() => {
                void practiceAccessQuery.refetch()
                if (practiceAccessQuery.data?.allowed) {
                  void profileQuery.refetch()
                }
              }}
            >
              Try again
            </Button>
          </Empty>
        </div>
      </>
    )
  }

  return (
    <>
      <DocumentTitle title="Dashboard" />
      {profileQuery.data.kind === 'student' ? (
        <StudentDashboard profile={profileQuery.data} />
      ) : (
        <TeacherDashboard profile={profileQuery.data} />
      )}
    </>
  )
}
