import { SearchIcon } from 'lucide-react'

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group'
import { RefreshButton } from '@/components/ui/refresh-button'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { useStudentPractices } from '@/hooks/use-student-practices'

type StudentPracticesController = ReturnType<typeof useStudentPractices>

export function StudentPracticesToolbar({
  controller,
}: {
  controller: StudentPracticesController
}) {
  const {
    query,
    search,
    setQuery,
    updateFilter,
    isRefreshing,
    refresh,
  } = controller

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <InputGroup className="sm:w-72">
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            placeholder="Search practices"
            aria-label="Search practices"
            onChange={(event) => setQuery(event.target.value)}
          />
        </InputGroup>
        <div className="grid gap-2 sm:grid-cols-3">
          <Select
            value={search.skill}
            onValueChange={(skill) =>
              updateFilter({ skill: skill as typeof search.skill })
            }
          >
            <SelectTrigger className="w-full sm:w-36">
              {search.skill === 'all'
                ? 'All skills'
                : search.skill === 'reading'
                  ? 'Reading'
                  : 'Listening'}
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All skills</SelectItem>
                <SelectItem value="reading">Reading</SelectItem>
                <SelectItem value="listening">Listening</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select
            value={search.attemptStatus}
            onValueChange={(attemptStatus) =>
              updateFilter({
                attemptStatus: attemptStatus as typeof search.attemptStatus,
              })
            }
          >
            <SelectTrigger className="w-full sm:w-36">
              {{
                all: 'All progress',
                not_started: 'Not started',
                in_progress: 'In progress',
                completed: 'Completed',
              }[search.attemptStatus]}
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All progress</SelectItem>
                <SelectItem value="not_started">Not started</SelectItem>
                <SelectItem value="in_progress">In progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select
            value={search.difficulty}
            onValueChange={(difficulty) =>
              updateFilter({
                difficulty: difficulty as typeof search.difficulty,
              })
            }
          >
            <SelectTrigger className="w-full sm:w-32">
              {{
                all: 'All levels',
                easy: 'Easy',
                medium: 'Medium',
                hard: 'Hard',
              }[search.difficulty]}
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All levels</SelectItem>
                <SelectItem value="easy">Easy</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="hard">Hard</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>
      <RefreshButton
        isPending={isRefreshing}
        label="Refresh practices"
        pendingLabel="Refreshing practices"
        onClick={() => void refresh()}
      />
    </div>
  )
}
