import {
  ActivityIcon,
  BarChart3Icon,
  CheckCircle2Icon,
  RefreshCwIcon,
  SearchIcon,
  TargetIcon,
  UsersIcon,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  LabelList,
  Line,
  XAxis,
  YAxis,
} from 'recharts'

import type {
  AnalyticsRange,
  PracticeAnalyticsAttemptDetail,
} from '@/components/dashboard/practice-detail/practice-analytics-actions'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { usePracticeAnalytics } from '@/hooks/use-practice-analytics'

const rangeLabels: Record<AnalyticsRange, string> = {
  all: 'All time',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
}

const trendConfig = {
  attempts: { label: 'Attempts', color: 'var(--chart-1)' },
  averageAccuracy: { label: 'Average accuracy', color: 'var(--chart-2)' },
} satisfies ChartConfig
const distributionConfig = {
  count: { label: 'Students', color: 'var(--chart-1)' },
} satisfies ChartConfig
const questionTypeConfig = {
  accuracy: { label: 'Accuracy', color: 'var(--chart-2)' },
} satisfies ChartConfig

function formatDuration(seconds: number | null) {
  if (seconds === null) return '—'
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`
}

function formatDate(value: number) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function KpiCard({
  icon: Icon,
  label,
  value,
  description,
}: {
  icon: typeof UsersIcon
  label: string
  value: string
  description: string
}) {
  return (
    <Card size="sm" className="gap-2">
      <CardHeader className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2">
        <Icon className="text-muted-foreground size-4" aria-hidden="true" />
        <CardDescription>{label}</CardDescription>
        <CardTitle className="col-span-2 text-2xl font-semibold tabular-nums">
          {value}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground text-xs">{description}</p>
      </CardContent>
    </Card>
  )
}

function AnalyticsSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-label="Loading analytics">
      <Skeleton className="h-10 w-full rounded-2xl" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-80 rounded-2xl" />
        ))}
      </div>
    </div>
  )
}

function AttemptReview({
  detail,
}: {
  detail: PracticeAnalyticsAttemptDetail | undefined
}) {
  if (!detail) {
    return <Skeleton className="mx-6 h-[70svh] rounded-2xl" />
  }

  return (
    <div className="flex flex-col gap-5 overflow-y-auto px-6 pb-6">
      <div className="grid grid-cols-3 gap-2">
        <Card size="sm">
          <CardHeader>
            <CardDescription>Score</CardDescription>
            <CardTitle>
              {detail.result.summary.rawScore}/{detail.result.summary.maxScore}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Accuracy</CardDescription>
            <CardTitle>{detail.result.summary.percentage}%</CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Band</CardDescription>
            <CardTitle>{detail.result.summary.estimatedBand ?? '—'}</CardTitle>
          </CardHeader>
        </Card>
      </div>
      {detail.result.sections.map((section) => (
        <section key={section.id} className="flex flex-col gap-2">
          <h3 className="font-heading text-sm font-medium">{section.title}</h3>
          {section.questions.map((question) => (
            <div
              key={question.id}
              className="grid gap-2 rounded-2xl border p-3 text-sm sm:grid-cols-[2rem_minmax(0,1fr)_auto]"
            >
              <span className="font-medium tabular-nums">
                {question.number}.
              </span>
              <div className="min-w-0">
                <p>{question.prompt || question.groupTitle}</p>
                <p className="text-muted-foreground mt-1 break-words">
                  {question.studentAnswer || 'No answer'}
                  {!question.isCorrect
                    ? ` · Correct: ${question.correctAnswer}`
                    : ''}
                </p>
              </div>
              <Badge variant={question.isCorrect ? 'secondary' : 'destructive'}>
                {question.isCorrect
                  ? 'Correct'
                  : question.studentAnswer
                    ? 'Incorrect'
                    : 'Unanswered'}
              </Badge>
            </div>
          ))}
        </section>
      ))}
    </div>
  )
}

export function PracticeAnalyticsDashboard({
  practiceId,
}: {
  practiceId: string
}) {
  const analytics = usePracticeAnalytics(practiceId)
  const data = analytics.summaryQuery.data
  const attempts = analytics.attemptsQuery.data

  if (analytics.summaryQuery.isPending) return <AnalyticsSkeleton />

  if (!data || analytics.summaryQuery.isError) {
    return (
      <Empty className="min-h-96 border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <BarChart3Icon />
          </EmptyMedia>
          <EmptyTitle>Analytics unavailable</EmptyTitle>
          <EmptyDescription>
            We could not load this practice’s analytics. Refresh to try again.
          </EmptyDescription>
        </EmptyHeader>
        <Button variant="outline" onClick={() => void analytics.refresh()}>
          <RefreshCwIcon data-icon="inline-start" /> Refresh
        </Button>
      </Empty>
    )
  }

  if (data.summary.totalAttempts === 0) {
    return (
      <div className="flex flex-col gap-4">
        <AnalyticsToolbar analytics={analytics} />
        <Empty className="min-h-96 border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ActivityIcon />
            </EmptyMedia>
            <EmptyTitle>No attempts in this period</EmptyTitle>
            <EmptyDescription>
              Analytics will appear after students start this practice.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <AnalyticsToolbar analytics={analytics} />

      {data.summary.legacyUngradedAttempts > 0 ? (
        <Alert>
          <ActivityIcon />
          <AlertTitle>Some results are not graded</AlertTitle>
          <AlertDescription>
            {data.summary.legacyUngradedAttempts} latest result
            {data.summary.legacyUngradedAttempts === 1 ? '' : 's'} count toward
            participation but not performance metrics.
          </AlertDescription>
        </Alert>
      ) : null}

      <section
        className="grid grid-cols-2 gap-3 lg:grid-cols-5"
        aria-label="Analytics summary"
      >
        <KpiCard
          icon={UsersIcon}
          label="Students"
          value={String(data.summary.students)}
          description="Distinct students who started"
        />
        <KpiCard
          icon={ActivityIcon}
          label="Attempts"
          value={String(data.summary.totalAttempts)}
          description={`${data.summary.submitted} submitted · ${data.summary.expired} expired · ${data.summary.active} active`}
        />
        <KpiCard
          icon={CheckCircle2Icon}
          label="Finished rate"
          value={`${data.summary.finishedRate}%`}
          description="Submitted and expired attempts"
        />
        <KpiCard
          icon={TargetIcon}
          label="Average accuracy"
          value={
            data.summary.averageAccuracy === null
              ? '—'
              : `${data.summary.averageAccuracy}%`
          }
          description="Latest graded result per student"
        />
        <KpiCard
          icon={BarChart3Icon}
          label="Median band"
          value={String(data.summary.medianBand ?? '—')}
          description={`Median time ${formatDuration(data.summary.medianDurationSeconds)}`}
        />
      </section>

      <section
        className="grid gap-4 xl:grid-cols-2"
        aria-label="Performance charts"
      >
        <Card>
          <CardHeader>
            <CardTitle>Attempts and performance</CardTitle>
            <CardDescription>
              {data.trend.reduce((sum, item) => sum + item.attempts, 0)} starts
              · bars show volume, line shows latest-result accuracy
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={trendConfig}
              className="h-72 w-full"
              aria-label="Attempts and average accuracy over time"
            >
              <ComposedChart accessibilityLayer data={data.trend}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="bucket"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis
                  yAxisId="attempts"
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  width={30}
                />
                <YAxis
                  yAxisId="accuracy"
                  orientation="right"
                  domain={[0, 100]}
                  tickFormatter={(value) => `${value}%`}
                  tickLine={false}
                  axisLine={false}
                  width={42}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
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
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Accuracy distribution</CardTitle>
            <CardDescription>
              {data.accuracyDistribution.reduce(
                (sum, item) => sum + item.count,
                0,
              )}{' '}
              latest graded student results
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={distributionConfig}
              className="h-72 w-full"
              aria-label="Student result accuracy distribution"
            >
              <BarChart accessibilityLayer data={data.accuracyDistribution}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="bucket"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  interval="preserveStartEnd"
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  width={30}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="count"
                  fill="var(--color-count)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Band distribution</CardTitle>
            <CardDescription>
              Estimated bands from eligible 40-question Reading results
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.bandDistribution.length ? (
              <ChartContainer
                config={distributionConfig}
                className="h-64 w-full"
                aria-label="Estimated IELTS band distribution"
              >
                <BarChart accessibilityLayer data={data.bandDistribution}>
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="band"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    width={30}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar
                    dataKey="count"
                    fill="var(--color-count)"
                    radius={[4, 4, 0, 0]}
                  >
                    <LabelList dataKey="count" position="top" />
                  </Bar>
                </BarChart>
              </ChartContainer>
            ) : (
              <Empty className="h-64">
                <EmptyHeader>
                  <EmptyTitle>Band estimate unavailable</EmptyTitle>
                  <EmptyDescription>
                    This practice has no eligible 40-question Reading results in
                    the selected period.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Accuracy by question type</CardTitle>
            <CardDescription>
              Unanswered questions remain in each type’s sample
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={questionTypeConfig}
              className="h-64 w-full"
              aria-label="Accuracy by question type"
            >
              <BarChart
                accessibilityLayer
                data={data.questionTypePerformance}
                layout="vertical"
                margin={{ left: 8, right: 40 }}
              >
                <CartesianGrid horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tickFormatter={(value) => `${value}%`}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="questionType"
                  tickLine={false}
                  axisLine={false}
                  width={100}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="accuracy"
                  fill="var(--color-accuracy)"
                  radius={[0, 4, 4, 0]}
                >
                  <LabelList
                    dataKey="accuracy"
                    position="right"
                    formatter={(value) => `${value}%`}
                  />
                </Bar>
              </BarChart>
            </ChartContainer>
            <p className="text-muted-foreground mt-2 text-xs">
              {data.questionTypePerformance
                .map((item) => `${item.questionType}: ${item.sampleSize}`)
                .join(' · ') || 'No graded question data'}
            </p>
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Latest student results</CardTitle>
          <CardDescription>
            One latest completed or expired result per student
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 px-0">
          <div className="relative mx-6 max-w-sm">
            <SearchIcon
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <Input
              value={analytics.query}
              onChange={(event) => analytics.setQuery(event.target.value)}
              className="pl-9"
              placeholder="Search student name or email"
              aria-label="Search student results"
            />
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Accuracy</TableHead>
                  <TableHead>Band</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Submitted</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attempts?.data.map((attempt) => (
                  <TableRow key={attempt.id}>
                    <TableCell>
                      <Button
                        variant="link"
                        className="h-auto justify-start p-0 text-left"
                        onClick={() =>
                          analytics.setSelectedAttemptId(attempt.id)
                        }
                      >
                        <span>
                          <span className="block font-medium">
                            {attempt.student.name}
                          </span>
                          <span className="text-muted-foreground block text-xs font-normal">
                            {attempt.student.email}
                          </span>
                        </span>
                      </Button>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {attempt.score}/{attempt.maxScore}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {attempt.accuracy}%
                    </TableCell>
                    <TableCell>{attempt.estimatedBand ?? '—'}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          attempt.status === 'expired' ? 'outline' : 'secondary'
                        }
                      >
                        {attempt.status === 'expired' ? 'Expired' : 'Submitted'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {formatDuration(attempt.durationSeconds)}
                    </TableCell>
                    <TableCell>{formatDate(attempt.submittedAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {!attempts?.data.length ? (
            <p className="text-muted-foreground px-6 text-sm">
              No graded student results match this search.
            </p>
          ) : null}
          {attempts ? (
            <div className="flex items-center justify-between gap-3 px-6">
              <p className="text-muted-foreground text-xs">
                Page {attempts.pagination.page} of{' '}
                {attempts.pagination.totalPages} · {attempts.pagination.total}{' '}
                students
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={
                    !attempts.pagination.hasPreviousPage ||
                    analytics.attemptsQuery.isFetching
                  }
                  onClick={() =>
                    analytics.setPage(Math.max(1, analytics.page - 1))
                  }
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={
                    !attempts.pagination.hasNextPage ||
                    analytics.attemptsQuery.isFetching
                  }
                  onClick={() => analytics.setPage(analytics.page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Sheet
        open={analytics.selectedAttemptId !== null}
        onOpenChange={(open) => {
          if (!open) analytics.setSelectedAttemptId(null)
        }}
      >
        <SheetContent className="w-full sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>
              {analytics.attemptQuery.data?.student.name ?? 'Student result'}
            </SheetTitle>
            <SheetDescription>
              {analytics.attemptQuery.data?.student.email ??
                'Loading the stored attempt review.'}
            </SheetDescription>
          </SheetHeader>
          <AttemptReview detail={analytics.attemptQuery.data} />
        </SheetContent>
      </Sheet>
    </div>
  )
}

function AnalyticsToolbar({
  analytics,
}: {
  analytics: ReturnType<typeof usePracticeAnalytics>
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <ToggleGroup
        multiple={false}
        value={[analytics.range]}
        onValueChange={(values) => {
          const value = values[0] as AnalyticsRange | undefined
          if (value) analytics.changeRange(value)
        }}
        variant="outline"
        spacing={0}
        aria-label="Analytics date range"
        className="max-w-full overflow-x-auto"
      >
        {(Object.keys(rangeLabels) as AnalyticsRange[]).map((range) => (
          <ToggleGroupItem key={range} value={range}>
            {rangeLabels[range]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Button
        variant="outline"
        size="sm"
        disabled={analytics.summaryQuery.isRefetching}
        onClick={() => void analytics.refresh()}
      >
        <RefreshCwIcon data-icon="inline-start" /> Refresh
      </Button>
    </div>
  )
}
