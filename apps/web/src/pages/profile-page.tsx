import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  ActivityIcon,
  CheckCircle2Icon,
  PencilIcon,
  TargetIcon,
  UsersIcon,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from 'recharts'

import type { ProfileResponse } from '@/components/dashboard/profile/profile-actions'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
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
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useProfileQuery, useUpdateProfile } from '@/hooks/use-profile'
import { DocumentTitle } from '@/lib/document-title'
import { paths } from '@/routes/paths'

const accuracyConfig = {
  accuracy: { label: 'Accuracy', color: 'var(--chart-1)' },
} satisfies ChartConfig
const teachingConfig = {
  attempts: { label: 'Attempts', color: 'var(--chart-1)' },
  averageAccuracy: { label: 'Accuracy', color: 'var(--chart-2)' },
} satisfies ChartConfig

function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'U'
  )
}

function date(value: number) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
    new Date(value),
  )
}

function duration(seconds: number) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`
}

function StatCard({
  label,
  value,
  note,
}: {
  label: string
  value: string
  note: string
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground text-xs">{note}</p>
      </CardContent>
    </Card>
  )
}

function ProfileSkeleton() {
  return (
    <div className="grid gap-5 p-4 lg:grid-cols-[18rem_minmax(0,1fr)] lg:p-6">
      <Skeleton className="h-[34rem] rounded-2xl" />
      <div className="grid gap-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  )
}

function EditProfileDialog({
  profile,
  open,
  onOpenChange,
}: {
  profile: ProfileResponse
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const mutation = useUpdateProfile()
  const [name, setName] = useState(profile.identity.name)
  const [image, setImage] = useState(profile.identity.image ?? '')
  const imageInvalid = image.length > 0 && !image.startsWith('https://')

  async function save() {
    try {
      await mutation.mutateAsync({
        name: name.trim(),
        image: image.trim() || null,
      })
      toast.success('Profile updated.')
      onOpenChange(false)
    } catch {
      toast.error(
        'Profile could not be updated. Check the fields and try again.',
      )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>
            Update the name and secure avatar URL shown across IELTS Practice.
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field data-invalid={name.trim().length < 2}>
            <FieldLabel htmlFor="profile-name">Display name</FieldLabel>
            <Input
              id="profile-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={name.trim().length < 2}
              maxLength={80}
            />
          </Field>
          <Field data-invalid={imageInvalid}>
            <FieldLabel htmlFor="profile-image">Avatar URL</FieldLabel>
            <Input
              id="profile-image"
              type="url"
              inputMode="url"
              placeholder="https://example.com/avatar.jpg"
              value={image}
              onChange={(event) => setImage(event.target.value)}
              aria-invalid={imageInvalid}
            />
            <FieldDescription>
              Optional. Use a direct HTTPS image URL.
            </FieldDescription>
          </Field>
        </FieldGroup>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={
              mutation.isPending || name.trim().length < 2 || imageInvalid
            }
            onClick={() => void save()}
          >
            {mutation.isPending ? <Spinner data-icon="inline-start" /> : null}
            {mutation.isPending ? 'Saving…' : 'Save changes'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function IdentityCard({
  profile,
  editable,
}: {
  profile: ProfileResponse
  editable: boolean
}) {
  const [editing, setEditing] = useState(false)
  const firstMetric =
    profile.kind === 'student'
      ? { label: 'Completed', value: profile.summary.completedPractices }
      : { label: 'Practices', value: profile.summary.createdPractices }
  const secondMetric =
    profile.kind === 'student'
      ? { label: 'Best band', value: profile.summary.bestEstimatedBand ?? '—' }
      : { label: 'Students', value: profile.summary.studentsReached }
  return (
    <>
      <Card className="h-fit lg:sticky lg:top-6">
        <CardHeader className="grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <Avatar>
            <AvatarImage
              src={profile.identity.image ?? undefined}
              alt={profile.identity.name}
            />
            <AvatarFallback>{initials(profile.identity.name)}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="truncate font-medium">
              {profile.identity.name}
            </span>
            <Badge variant="secondary" className="capitalize">
              {profile.identity.role}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-2 text-center">
            <div>
              <p className="text-xl font-semibold tabular-nums">
                {firstMetric.value}
              </p>
              <p className="text-muted-foreground text-xs">
                {firstMetric.label}
              </p>
            </div>
            <div>
              <p className="text-xl font-semibold tabular-nums">
                {secondMetric.value}
              </p>
              <p className="text-muted-foreground text-xs">
                {secondMetric.label}
              </p>
            </div>
          </div>
          <dl className="grid gap-3 text-sm">
            <div>
              <dt className="text-muted-foreground text-xs">Email</dt>
              <dd className="break-all">{profile.identity.email}</dd>
            </div>
            <div>
              <dt className="sr-only">Verification</dt>
              <dd>
                {profile.identity.emailVerified ? (
                  <Badge>
                    <CheckCircle2Icon aria-hidden="true" />
                    Verified
                  </Badge>
                ) : (
                  <Badge variant="destructive">Not verified</Badge>
                )}
              </dd>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-muted-foreground text-xs">Joined</dt>
                <dd>{date(profile.identity.joinedAt)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">Updated</dt>
                <dd>{date(profile.identity.updatedAt)}</dd>
              </div>
            </div>
          </dl>
          {editable ? (
            <Button variant="outline" onClick={() => setEditing(true)}>
              <PencilIcon data-icon="inline-start" />
              Edit profile
            </Button>
          ) : null}
        </CardContent>
      </Card>
      {editable && editing ? (
        <EditProfileDialog profile={profile} open onOpenChange={setEditing} />
      ) : null}
    </>
  )
}

function LegacyNotice({ count }: { count: number }) {
  return count ? (
    <Alert>
      <ActivityIcon />
      <AlertTitle>Some attempts have legacy data</AlertTitle>
      <AlertDescription>
        {count} completed attempt{count === 1 ? '' : 's'} count toward activity,
        but not accuracy or band summaries because no immutable result snapshot
        is available.
      </AlertDescription>
    </Alert>
  ) : null
}

function StudentData({
  profile,
  studentView,
}: {
  profile: Extract<ProfileResponse, { kind: 'student' }>
  studentView: boolean
}) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section
        className="grid grid-cols-2 gap-3 xl:grid-cols-4"
        aria-label="Learning summary"
      >
        <StatCard
          label="Practices completed"
          value={String(profile.summary.completedPractices)}
          note={`${profile.summary.totalAttempts} total attempts`}
        />
        <StatCard
          label="Average accuracy"
          value={
            profile.summary.averageAccuracy === null
              ? '—'
              : `${profile.summary.averageAccuracy}%`
          }
          note="Latest result per practice"
        />
        <StatCard
          label="Best estimated band"
          value={String(profile.summary.bestEstimatedBand ?? '—')}
          note="Eligible graded results"
        />
        <StatCard
          label="Practice time"
          value={duration(profile.summary.totalDurationSeconds)}
          note={`${profile.summary.activeAttempts} active now`}
        />
      </section>
      <LegacyNotice count={profile.summary.legacyUngradedAttempts} />
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Accuracy journey</CardTitle>
            <CardDescription>
              Latest 12 graded attempts, in completion order
            </CardDescription>
          </CardHeader>
          <CardContent>
            {profile.accuracyTrend.length ? (
              <>
                <ChartContainer
                  config={accuracyConfig}
                  className="h-64 w-full"
                  aria-label="Accuracy trend across recent attempts"
                >
                  <LineChart accessibilityLayer data={profile.accuracyTrend}>
                    <CartesianGrid vertical={false} />
                    <XAxis
                      dataKey="completedAt"
                      tickFormatter={date}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tickFormatter={(value) => `${value}%`}
                      tickLine={false}
                      axisLine={false}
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
                    <Line
                      dataKey="accuracy"
                      stroke="var(--color-accuracy)"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ChartContainer>
                <p className="text-muted-foreground text-xs">
                  Each point is labelled by practice in the chart tooltip;
                  higher percentages indicate more correct answers.
                </p>
              </>
            ) : (
              <NoActivity
                title="No accuracy history"
                description="Graded results will build an accuracy journey here."
              />
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Performance by skill</CardTitle>
            <CardDescription>
              Latest graded result per completed practice
            </CardDescription>
          </CardHeader>
          <CardContent>
            {profile.skillPerformance.length ? (
              <>
                <ChartContainer
                  config={accuracyConfig}
                  className="h-64 w-full"
                  aria-label="Average accuracy by IELTS skill"
                >
                  <BarChart accessibilityLayer data={profile.skillPerformance}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="skill" tickLine={false} axisLine={false} />
                    <YAxis
                      domain={[0, 100]}
                      tickFormatter={(value) => `${value}%`}
                      tickLine={false}
                      axisLine={false}
                    />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar
                      dataKey="accuracy"
                      fill="var(--color-accuracy)"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ChartContainer>
                <p className="text-muted-foreground text-xs">
                  {profile.skillPerformance
                    .map(
                      (item) =>
                        `${item.skill}: ${item.accuracy}% across ${item.practices} practice${item.practices === 1 ? '' : 's'}`,
                    )
                    .join(' · ')}
                </p>
              </>
            ) : (
              <NoActivity
                title="No skill summary"
                description="Complete a graded practice to compare IELTS skills."
              />
            )}
          </CardContent>
        </Card>
      </div>
      <ResultsTable profile={profile} studentView={studentView} />
    </div>
  )
}

function NoActivity({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <Empty className="h-56">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <TargetIcon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

function ResultsTable({
  profile,
  studentView,
}: {
  profile: Extract<ProfileResponse, { kind: 'student' }>
  studentView: boolean
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent practice results</CardTitle>
        <CardDescription>
          Latest 10 completed or expired attempts
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto px-0">
        {profile.recentResults.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Practice</TableHead>
                <TableHead>Skill</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Accuracy</TableHead>
                <TableHead>Band</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Completed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {profile.recentResults.map((result) => {
                const href = studentView
                  ? `${paths.practiceDetail(result.practiceId)}?tab=analytics&attemptId=${encodeURIComponent(result.attemptId)}`
                  : paths.practiceResult(result.attemptId)
                return (
                  <TableRow key={result.attemptId}>
                    <TableCell>
                      <Link
                        className="font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                        to={href}
                      >
                        {result.title}
                      </Link>
                      {!result.graded ? (
                        <span className="text-muted-foreground block text-xs">
                          Legacy result
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="capitalize">{result.skill}</TableCell>
                    <TableCell>
                      {result.score === null
                        ? '—'
                        : `${result.score}/${result.maxScore}`}
                    </TableCell>
                    <TableCell>
                      {result.accuracy === null ? '—' : `${result.accuracy}%`}
                    </TableCell>
                    <TableCell>{result.band ?? '—'}</TableCell>
                    <TableCell>
                      {result.durationSeconds === null
                        ? '—'
                        : duration(result.durationSeconds)}
                    </TableCell>
                    <TableCell>{date(result.completedAt)}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        ) : (
          <NoActivity
            title="No practice results"
            description="Completed practices will appear here."
          />
        )}
      </CardContent>
    </Card>
  )
}

function TeacherData({
  profile,
}: {
  profile: Extract<ProfileResponse, { kind: 'teacher' }>
}) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <section
        className="grid grid-cols-2 gap-3 xl:grid-cols-4"
        aria-label="Teaching summary"
      >
        <StatCard
          label="Created practices"
          value={String(profile.summary.createdPractices)}
          note={`${profile.summary.publishedPractices} published`}
        />
        <StatCard
          label="Students reached"
          value={String(profile.summary.studentsReached)}
          note="Across owned practices"
        />
        <StatCard
          label="Total attempts"
          value={String(profile.summary.totalAttempts)}
          note="Starts across all practices"
        />
        <StatCard
          label="Average accuracy"
          value={
            profile.summary.averageAccuracy === null
              ? '—'
              : `${profile.summary.averageAccuracy}%`
          }
          note="Latest student result"
        />
      </section>
      <LegacyNotice count={profile.summary.legacyUngradedAttempts} />
      <Card>
        <CardHeader>
          <CardTitle>Teaching reach and performance</CardTitle>
          <CardDescription>
            Attempt volume and latest-result accuracy by month
          </CardDescription>
        </CardHeader>
        <CardContent>
          {profile.trend.length ? (
            <>
              <ChartContainer
                config={teachingConfig}
                className="h-72 w-full"
                aria-label="Owned practice attempts and average accuracy over time"
              >
                <ComposedChart accessibilityLayer data={profile.trend}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="bucket" tickLine={false} axisLine={false} />
                  <YAxis
                    yAxisId="attempts"
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    yAxisId="accuracy"
                    orientation="right"
                    domain={[0, 100]}
                    tickFormatter={(value) => `${value}%`}
                    tickLine={false}
                    axisLine={false}
                  />
                  <ChartTooltip content={<ChartTooltipContent />} />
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
              <p className="text-muted-foreground text-xs">
                Bars show attempt starts. Accuracy is available in the tooltip
                and summary when graded snapshots exist.
              </p>
            </>
          ) : (
            <NoActivity
              title="No teaching activity"
              description="Attempts on practices you create will appear here."
            />
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Recently created practices</CardTitle>
          <CardDescription>
            Open a practice directly in Analytics
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto px-0">
          {profile.recentPractices.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Practice</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Students</TableHead>
                  <TableHead>Attempts</TableHead>
                  <TableHead>Accuracy</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profile.recentPractices.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Link
                        className="font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                        to={`${paths.practiceDetail(item.id)}?tab=analytics`}
                      >
                        {item.title}
                      </Link>
                      <span className="text-muted-foreground block text-xs capitalize">
                        {item.skill}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          item.status === 'published' ? 'default' : 'outline'
                        }
                        className="capitalize"
                      >
                        {item.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{item.studentCount}</TableCell>
                    <TableCell>{item.attemptCount}</TableCell>
                    <TableCell>
                      {item.averageAccuracy === null
                        ? '—'
                        : `${item.averageAccuracy}%`}
                    </TableCell>
                    <TableCell>{date(item.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <NoActivity
              title="No practices created"
              description="Create a practice to begin tracking teaching outcomes."
            />
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export function ProfilePage({
  studentView = false,
}: {
  studentView?: boolean
}) {
  const { studentId } = useParams<{ studentId: string }>()
  const query = useProfileQuery(
    studentView ? studentId : undefined,
    Boolean(!studentView || studentId),
  )
  if (query.isPending) return <ProfileSkeleton />
  if (!query.data || query.isError)
    return (
      <div className="p-4 lg:p-6">
        <Empty className="min-h-96 border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UsersIcon />
            </EmptyMedia>
            <EmptyTitle>Profile unavailable</EmptyTitle>
            <EmptyDescription>
              This profile could not be loaded or is no longer available.
            </EmptyDescription>
          </EmptyHeader>
          <Button variant="outline" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </Empty>
      </div>
    )
  const profile = query.data
  return (
    <>
      <DocumentTitle title={studentView ? profile.identity.name : 'Profile'} />
      <div className="grid items-start gap-5 p-4 lg:grid-cols-[18rem_minmax(0,1fr)] lg:p-6">
        <IdentityCard profile={profile} editable={!studentView} />
        {profile.kind === 'student' ? (
          <StudentData profile={profile} studentView={studentView} />
        ) : (
          <TeacherData profile={profile} />
        )}
      </div>
    </>
  )
}
