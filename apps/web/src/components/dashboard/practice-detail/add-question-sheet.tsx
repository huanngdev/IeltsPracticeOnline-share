import { useState } from 'react'
import { PlusIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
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
import { Textarea } from '@/components/ui/textarea'

const questionTypeLabels = {
  multiple_choice_single: 'Multiple choice',
  true_false_not_given: 'True / False / Not Given',
  matching_headings: 'Matching headings',
  summary_completion: 'Summary completion',
  short_answer: 'Short answer',
}

type QuestionType = keyof typeof questionTypeLabels

export function AddQuestionSheet() {
  const [open, setOpen] = useState(false)
  const [questionType, setQuestionType] = useState<QuestionType>(
    'multiple_choice_single',
  )

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button size="sm" />}>
        <PlusIcon data-icon="inline-start" />
        Add question
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Add question</SheetTitle>
          <SheetDescription>
            Create the question shell first. Answers, locations, and review
            notes can be refined after it appears in the list.
          </SheetDescription>
        </SheetHeader>

        <div className="px-6">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="question-type">Question type</FieldLabel>
              <Select
                value={questionType}
                onValueChange={(value) =>
                  setQuestionType(value as QuestionType)
                }
              >
                <SelectTrigger id="question-type" className="w-full">
                  {questionTypeLabels[questionType]}
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {Object.entries(questionTypeLabels).map(
                      ([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ),
                    )}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="question-title">Question range</FieldLabel>
              <Input id="question-title" placeholder="e.g. Questions 14-18" />
            </Field>
            <Field>
              <FieldLabel htmlFor="question-instructions">
                Instructions
              </FieldLabel>
              <Textarea
                id="question-instructions"
                placeholder="Write the student-facing instruction for this question group."
              />
            </Field>
          </FieldGroup>
        </div>

        <SheetFooter>
          <Button type="button" onClick={() => setOpen(false)}>
            <PlusIcon data-icon="inline-start" />
            Add to practice
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
