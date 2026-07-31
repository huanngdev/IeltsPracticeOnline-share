import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from '@/components/ui/pagination'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

export type DashboardPaginationState = {
  page: number
  pageSize: number
  total: number
  totalPages: number
  hasPreviousPage: boolean
  hasNextPage: boolean
}

export type DashboardPaginationModel = {
  pagination: DashboardPaginationState
  itemLabel: string
  isLoading: boolean
  pageSizeOptions: number[]
  showTopBorder?: boolean
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}

function getPageNumbers(page: number, totalPages: number) {
  const start = Math.max(1, page - 2)
  const end = Math.min(totalPages, start + 4)
  const adjustedStart = Math.max(1, end - 4)

  return Array.from(
    { length: end - adjustedStart + 1 },
    (_, index) => adjustedStart + index,
  )
}

export function DashboardPagination({
  model,
  className,
}: {
  model: DashboardPaginationModel
  className?: string
}) {
  const {
    pagination,
    itemLabel,
    isLoading,
    pageSizeOptions,
    showTopBorder = true,
    onPageChange,
    onPageSizeChange,
  } = model
  const firstRecord =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1
  const lastRecord = Math.min(
    pagination.page * pagination.pageSize,
    pagination.total,
  )

  return (
    <div
      className={cn(
        'flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between',
        showTopBorder && 'border-t',
        className,
      )}
    >
      <p className="text-muted-foreground text-sm">
        Showing {firstRecord}-{lastRecord} of {pagination.total} {itemLabel}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Select
          value={String(pagination.pageSize)}
          onValueChange={(value) => onPageSizeChange(Number(value))}
        >
          <SelectTrigger size="sm" className="w-full sm:w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {pageSizeOptions.map((pageSize) => (
                <SelectItem key={pageSize} value={String(pageSize)}>
                  {pageSize} / page
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <Pagination className="w-auto justify-start">
          <PaginationContent>
            <PaginationItem>
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                disabled={!pagination.hasPreviousPage || isLoading}
                aria-label="Previous page"
                onClick={() => onPageChange(pagination.page - 1)}
              >
                <ChevronLeftIcon />
              </Button>
            </PaginationItem>
            {getPageNumbers(pagination.page, pagination.totalPages).map(
              (pageNumber) => (
                <PaginationItem key={pageNumber}>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant={
                      pageNumber === pagination.page ? 'outline' : 'ghost'
                    }
                    disabled={isLoading}
                    aria-current={
                      pageNumber === pagination.page ? 'page' : undefined
                    }
                    onClick={() => onPageChange(pageNumber)}
                  >
                    {pageNumber}
                  </Button>
                </PaginationItem>
              ),
            )}
            <PaginationItem>
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                disabled={!pagination.hasNextPage || isLoading}
                aria-label="Next page"
                onClick={() => onPageChange(pagination.page + 1)}
              >
                <ChevronRightIcon />
              </Button>
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  )
}
