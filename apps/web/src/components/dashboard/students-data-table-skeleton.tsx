import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const headers = [
  'Student',
  'Email',
  'User ID',
  'Role',
  'Verification',
  'Joined',
  'Updated',
]

function StudentRowSkeleton() {
  return (
    <TableRow>
      <TableCell>
        <div className="flex min-w-52 items-center gap-3">
          <Skeleton className="size-8 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-32 rounded-md" />
            <Skeleton className="h-3 w-24 rounded-md" />
          </div>
        </div>
      </TableCell>
      <TableCell>
        <Skeleton className="h-4 w-44 rounded-md" />
      </TableCell>
      <TableCell>
        <Skeleton className="h-3 w-28 rounded-md" />
      </TableCell>
      <TableCell>
        <Skeleton className="h-5 w-16 rounded-full" />
      </TableCell>
      <TableCell>
        <Skeleton className="h-5 w-24 rounded-full" />
      </TableCell>
      <TableCell>
        <Skeleton className="h-4 w-20 rounded-md" />
      </TableCell>
      <TableCell>
        <Skeleton className="h-4 w-20 rounded-md" />
      </TableCell>
    </TableRow>
  )
}

export function StudentsDataTableSkeleton() {
  return (
    <>
      <div aria-hidden="true">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {headers.map((header) => (
                  <TableHead key={header} className="whitespace-nowrap">
                    {header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 10 }, (_, index) => (
                <StudentRowSkeleton key={index} />
              ))}
            </TableBody>
          </Table>
        </div>
        <div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <Skeleton className="h-4 w-44 rounded-md" />
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-28 rounded-md" />
            <Skeleton className="h-8 w-40 rounded-md" />
          </div>
        </div>
      </div>
      <span role="status" className="sr-only">
        Loading student accounts...
      </span>
    </>
  )
}
