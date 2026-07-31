import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from '@tanstack/react-table'
import { CheckCircle2Icon, SearchIcon, XCircleIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

import { DashboardPagination } from '@/components/dashboard/dashboard-pagination'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group'
import { RefreshButton } from '@/components/ui/refresh-button'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { StudentsDataTableSkeleton } from './students-data-table-skeleton'
import { paths } from '@/routes/paths'

export type ManagedStudent = {
  id: string
  name: string
  email: string
  emailVerified: boolean
  image: string | null
  role: 'student' | 'teacher' | 'admin'
  canAccessPractices: boolean
  createdAt: number
  updatedAt: number
}

export type StudentsPagination = {
  page: number
  pageSize: number
  total: number
  totalPages: number
  hasPreviousPage: boolean
  hasNextPage: boolean
}

type StudentsDataTableProps = {
  data: ManagedStudent[]
  pagination: StudentsPagination
  search: string
  isLoading?: boolean
  isRefreshing?: boolean
  pendingStudentId?: string | null
  onSearchChange: (search: string) => void
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  onRefresh?: () => void
  onPracticeAccessChange: (
    studentId: string,
    canAccessPractices: boolean,
  ) => void
}

const dateFormatter = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

function getInitials(name: string, email: string) {
  const source = name.trim() || email
  const parts = source.split(/\s+/).filter(Boolean)

  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`.toUpperCase()
  }

  return source.slice(0, 2).toUpperCase()
}

function formatDate(date: number) {
  return dateFormatter.format(new Date(date))
}

function getColumns({
  pendingStudentId,
  onPracticeAccessChange,
}: Pick<
  StudentsDataTableProps,
  'pendingStudentId' | 'onPracticeAccessChange'
>): ColumnDef<ManagedStudent>[] {
  return [
    {
      accessorKey: 'name',
      header: 'Student',
      cell: ({ row }) => (
        <Link
          to={paths.studentProfile(row.original.id)}
          className="flex min-w-52 items-center gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2"
          aria-label={`View ${row.original.name || row.original.email}'s profile`}
        >
          <Avatar>
            <AvatarImage src={row.original.image ?? undefined} alt="" />
            <AvatarFallback>
              {getInitials(row.original.name, row.original.email)}
            </AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-medium">
              {row.original.name || 'Unnamed student'}
            </span>
            <span className="text-muted-foreground truncate text-xs">
              Student profile
            </span>
          </div>
        </Link>
      ),
    },
    {
      accessorKey: 'email',
      header: 'Email',
      cell: ({ row }) => (
        <span className="text-muted-foreground block min-w-56 truncate text-sm">
          {row.original.email}
        </span>
      ),
    },
    {
      accessorKey: 'canAccessPractices',
      header: 'Practice access',
      cell: ({ row }) => {
        const label = row.original.name || row.original.email
        return (
          <div className="flex min-w-36 items-center gap-3">
            <Switch
              checked={row.original.canAccessPractices}
              disabled={pendingStudentId !== null}
              aria-label={`${row.original.canAccessPractices ? 'Disable' : 'Enable'} practice access for ${label}`}
              onCheckedChange={(checked) =>
                onPracticeAccessChange(row.original.id, checked)
              }
            />
            <span className="text-muted-foreground text-sm">
              {row.original.canAccessPractices ? 'Enabled' : 'Disabled'}
            </span>
          </div>
        )
      },
    },
    {
      accessorKey: 'role',
      header: 'Role',
      cell: ({ row }) => (
        <Badge variant="outline" className="capitalize">
          {row.original.role}
        </Badge>
      ),
    },
    {
      accessorKey: 'emailVerified',
      header: 'Verification',
      cell: ({ row }) =>
        row.original.emailVerified ? (
          <Badge variant="secondary">
            <CheckCircle2Icon data-icon="inline-start" />
            Verified
          </Badge>
        ) : (
          <Badge variant="outline">
            <XCircleIcon data-icon="inline-start" />
            Unverified
          </Badge>
        ),
    },
    {
      accessorKey: 'createdAt',
      header: 'Joined',
      cell: ({ row }) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {formatDate(row.original.createdAt)}
        </span>
      ),
    },
    {
      accessorKey: 'updatedAt',
      header: 'Updated',
      cell: ({ row }) => (
        <span className="text-muted-foreground whitespace-nowrap">
          {formatDate(row.original.updatedAt)}
        </span>
      ),
    },
  ]
}

function StudentsTableEmpty() {
  return (
    <Empty className="min-h-72">
      <EmptyMedia variant="icon">
        <SearchIcon />
      </EmptyMedia>
      <EmptyHeader>
        <EmptyTitle>No students found</EmptyTitle>
        <EmptyDescription>
          Try a different search term or clear the search field.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

export function StudentsDataTable({
  model,
}: {
  model: StudentsDataTableProps
}) {
  const {
    data,
    pagination,
    search,
    isLoading = false,
    isRefreshing = false,
    pendingStudentId = null,
    onSearchChange,
    onPageChange,
    onPageSizeChange,
    onRefresh,
    onPracticeAccessChange,
  } = model
  const columns = getColumns({
    pendingStudentId,
    onPracticeAccessChange,
  })
  // TanStack Table intentionally returns callable table helpers that React Compiler cannot memoize.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: pagination.totalPages,
  })
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-xl font-medium tracking-normal">
            Manage Students
          </h1>
          <p className="text-muted-foreground text-sm">
            Control which students can open protected practice resources.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:max-w-md sm:flex-row">
          {onRefresh ? (
            <RefreshButton isPending={isRefreshing} onClick={onRefresh} />
          ) : null}
          <InputGroup>
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              value={search}
              placeholder="Search by name or email"
              aria-label="Search students by name or email"
              onChange={(event) => onSearchChange(event.target.value)}
            />
          </InputGroup>
        </div>
      </div>

      <div className="bg-background overflow-hidden rounded-xl border">
        {isLoading ? (
          <StudentsDataTableSkeleton />
        ) : data.length === 0 ? (
          <StudentsTableEmpty />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id} className="whitespace-nowrap">
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {isLoading ? null : (
          <DashboardPagination
            model={{
              pagination,
              itemLabel: 'students',
              isLoading: isRefreshing,
              pageSizeOptions: [10, 20, 30, 50],
              onPageChange,
              onPageSizeChange,
            }}
          />
        )}
      </div>
    </div>
  )
}
