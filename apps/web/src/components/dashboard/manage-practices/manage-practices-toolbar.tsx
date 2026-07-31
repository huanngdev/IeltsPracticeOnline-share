import { SearchIcon } from 'lucide-react'

import { CreatePracticeSheet } from './create-practice-sheet'
import {
  difficultyFilterLabels,
  skillFilterLabels,
  statusFilterLabels,
} from './practice-labels'
import type {
  PracticeDifficultyFilter,
  PracticeSkillFilter,
  PracticeStatusFilter,
} from './types'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { usePracticeFilters } from '@/hooks/use-manage-practices'
import { useRefreshPractices } from '@/hooks/use-practices'
import { useManagePracticesSearch } from '@/hooks/use-route-search'
import { RefreshButton } from '@/components/ui/refresh-button'

export function ManagePracticesToolbar() {
  const { search } = useManagePracticesSearch()
  const { isRefreshing, refresh } = useRefreshPractices(search)
  const {
    query,
    skill,
    status,
    difficulty,
    setQuery,
    setSkill,
    setStatus,
    setDifficulty,
  } = usePracticeFilters()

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
            value={skill}
            onValueChange={(value) => setSkill(value as PracticeSkillFilter)}
          >
            <SelectTrigger className="w-full sm:w-36">
              {skillFilterLabels[skill]}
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
            value={status}
            onValueChange={(value) => setStatus(value as PracticeStatusFilter)}
          >
            <SelectTrigger className="w-full sm:w-36">
              {statusFilterLabels[status]}
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
                <SelectItem value="needs_review">Needs review</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select
            value={difficulty}
            onValueChange={(value) =>
              setDifficulty(value as PracticeDifficultyFilter)
            }
          >
            <SelectTrigger className="w-full sm:w-32">
              {difficultyFilterLabels[difficulty]}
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
      <div className="flex items-center gap-2">
        <RefreshButton
          isPending={isRefreshing}
          label="Refresh practices"
          pendingLabel="Refreshing practices"
          onClick={() => void refresh()}
        />
        <CreatePracticeSheet />
      </div>
    </div>
  )
}
