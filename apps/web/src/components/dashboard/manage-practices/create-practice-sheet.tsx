import { PlusIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { useCreatePractice } from '@/hooks/use-create-practice'

import { practiceTemplates } from './manage-practices-data'
import { difficultyLabels, skillLabels } from './practice-labels'
import { PracticeSkillIcon } from './practice-skill-icon'
import type { PracticeDifficulty, PracticeSkill } from './types'

export function CreatePracticeSheet() {
  const {
    open,
    title,
    skill,
    difficulty,
    description,
    isCreating,
    canCreate,
    setTitle,
    setSkill,
    setDifficulty,
    setDescription,
    handleOpenChange,
    handleCreate,
  } = useCreatePractice()

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger render={<Button />}>
        <PlusIcon data-icon="inline-start" />
        Create practice
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Create practice</SheetTitle>
          <SheetDescription>
            Start with an empty IELTS practice draft, then upload source files
            and generate questions from the detail page.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-6 px-6">
          <div className="grid gap-3 sm:grid-cols-2">
            {practiceTemplates.map((template) => (
              <button
                key={template.skill}
                type="button"
                className={cn(
                  'bg-background hover:bg-muted/60 flex min-h-32 flex-col gap-3 rounded-xl border p-4 text-left transition-colors',
                  skill === template.skill && 'border-primary bg-primary/5',
                )}
                onClick={() => setSkill(template.skill)}
              >
                <span className="text-muted-foreground flex items-center gap-2 text-sm font-medium">
                  <PracticeSkillIcon skill={template.skill} />
                  {skillLabels[template.skill]}
                </span>
                <span className="font-heading text-base font-medium">
                  {template.title}
                </span>
                <span className="text-muted-foreground text-sm">
                  {template.description}
                </span>
              </button>
            ))}
          </div>

          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="practice-title">Title</FieldLabel>
              <Input
                id="practice-title"
                value={title}
                placeholder="e.g. Renewable energy and rural towns"
                onChange={(event) => setTitle(event.target.value)}
              />
              <FieldDescription>
                Use a teacher-friendly title. Students can see this after
                publishing.
              </FieldDescription>
            </Field>

            <div className="grid gap-2 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="practice-skill">Skill</FieldLabel>
                <Select
                  value={skill}
                  onValueChange={(value) => setSkill(value as PracticeSkill)}
                >
                  <SelectTrigger id="practice-skill" className="w-full">
                    {skillLabels[skill]}
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="reading">Reading</SelectItem>
                      <SelectItem value="listening">Listening</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="practice-difficulty">
                  Difficulty
                </FieldLabel>
                <Select
                  value={difficulty}
                  onValueChange={(value) =>
                    setDifficulty(value as PracticeDifficulty)
                  }
                >
                  <SelectTrigger id="practice-difficulty" className="w-full">
                    {difficultyLabels[difficulty]}
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="easy">Easy</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="hard">Hard</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="practice-description">
                Description
              </FieldLabel>
              <Textarea
                id="practice-description"
                value={description}
                placeholder="Describe the topic, question style, or review focus."
                onChange={(event) => setDescription(event.target.value)}
              />
            </Field>
          </FieldGroup>
        </div>

        <SheetFooter>
          <Button type="button" disabled={!canCreate} onClick={handleCreate}>
            {isCreating ? <Spinner data-icon="inline-start" /> : null}
            Create draft
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isCreating}
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
