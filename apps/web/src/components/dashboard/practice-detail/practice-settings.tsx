import type { ManagedPractice } from '@/components/dashboard/manage-practices/types'
import type { ReactNode } from 'react'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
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
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import type { PracticeSettingsController } from '@/hooks/use-practice-settings'
import { cn } from '@/lib/utils'

function SettingsSection({
  children,
  description,
  priority = false,
  title,
}: {
  children: ReactNode
  description: string
  priority?: boolean
  title: string
}) {
  return (
    <section
      className={cn(
        'grid gap-6 py-8 lg:grid-cols-[minmax(15rem,0.7fr)_minmax(0,1.45fr)] lg:gap-12 xl:grid-cols-[minmax(18rem,0.7fr)_minmax(0,1.55fr)] xl:gap-16',
        priority && 'border-primary border-l-2 pl-5 sm:pl-6',
      )}
    >
      <div className="flex flex-col gap-1.5">
        <h2 className="font-heading text-base font-medium">{title}</h2>
        <p className="text-muted-foreground max-w-sm text-sm leading-relaxed">
          {description}
        </p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

export function PracticeSettings({
  practice,
  settings,
}: {
  practice: ManagedPractice
  settings: PracticeSettingsController
}) {
  const { values, errors, setValue, isSaving } = settings
  const timerMinutes =
    values.timerSeconds === null ? '' : values.timerSeconds / 60

  return (
    <div className="w-full">
      <SettingsSection
        priority
        title="Publication"
        description="Control when the saved practice becomes available to learners."
      >
        <FieldGroup>
          <Field className="sm:max-w-sm">
            <FieldLabel htmlFor="settings-status">Status</FieldLabel>
            <Select
              value={values.status}
              disabled={isSaving}
              onValueChange={(value) =>
                setValue('status', value as ManagedPractice['status'])
              }
            >
              <SelectTrigger id="settings-status" className="w-full">
                {values.status === 'published'
                  ? 'Published'
                  : values.status === 'archived'
                    ? 'Archived'
                    : 'Draft'}
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            <FieldDescription>
              {values.status === 'published'
                ? 'Students can find and open this practice.'
                : values.status === 'archived'
                  ? 'Hidden from students and retained for teacher records.'
                  : 'Only teachers can see this practice.'}
            </FieldDescription>
          </Field>
        </FieldGroup>
      </SettingsSection>

      <Separator />

      <SettingsSection
        title="Practice details"
        description="This information helps teachers identify the practice and tells learners what to expect."
      >
        <FieldGroup>
          <Field data-invalid={Boolean(errors.title)}>
            <FieldLabel htmlFor="settings-title">Title</FieldLabel>
            <Input
              id="settings-title"
              className="max-w-xl"
              value={values.title}
              maxLength={160}
              disabled={isSaving}
              aria-invalid={Boolean(errors.title)}
              onChange={(event) => setValue('title', event.target.value)}
            />
            {errors.title ? <FieldError>{errors.title}</FieldError> : null}
          </Field>
          <Field data-invalid={Boolean(errors.description)}>
            <FieldLabel htmlFor="settings-description">Description</FieldLabel>
            <Textarea
              id="settings-description"
              className="min-h-24 max-w-2xl"
              value={values.description}
              maxLength={1000}
              disabled={isSaving}
              aria-invalid={Boolean(errors.description)}
              placeholder="Describe the topic and what learners will practise."
              onChange={(event) => setValue('description', event.target.value)}
            />
            <FieldDescription>
              {values.description.length}/1,000 characters
            </FieldDescription>
            {errors.description ? (
              <FieldError>{errors.description}</FieldError>
            ) : null}
          </Field>
        </FieldGroup>
      </SettingsSection>

      <Separator />

      <SettingsSection
        title="Test configuration"
        description="Set the level and time learners receive for each attempt."
      >
        <FieldGroup>
          <Field className="sm:max-w-xs">
            <FieldLabel htmlFor="settings-difficulty">Difficulty</FieldLabel>
            <Select
              value={values.difficulty}
              disabled={isSaving}
              onValueChange={(value) =>
                setValue('difficulty', value as ManagedPractice['difficulty'])
              }
            >
              <SelectTrigger id="settings-difficulty" className="w-full">
                {values.difficulty.charAt(0).toUpperCase() +
                  values.difficulty.slice(1)}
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
          {practice.skill === 'reading' ? (
            <Field className="sm:max-w-xs">
              <FieldLabel htmlFor="settings-reading-module">
                Reading module
              </FieldLabel>
              <Select
                value={values.readingModule}
                disabled={isSaving}
                onValueChange={(value) =>
                  setValue(
                    'readingModule',
                    value as ManagedPractice['readingModule'],
                  )
                }
              >
                <SelectTrigger id="settings-reading-module" className="w-full">
                  {values.readingModule === 'academic'
                    ? 'Academic'
                    : 'General Training'}
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="academic">Academic</SelectItem>
                    <SelectItem value="general_training">
                      General Training
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldDescription>
                Used to calculate an estimated Reading band for standard
                40-question tests.
              </FieldDescription>
            </Field>
          ) : null}
          <Field
            className="sm:max-w-sm"
            data-invalid={Boolean(errors.timerSeconds)}
          >
            <FieldLabel htmlFor="settings-timer">Time limit</FieldLabel>
            <div className="flex max-w-48 items-center gap-2">
              <Input
                id="settings-timer"
                type="number"
                min={1}
                max={120}
                value={timerMinutes}
                disabled={isSaving}
                aria-invalid={Boolean(errors.timerSeconds)}
                onChange={(event) => {
                  const minutes = event.target.valueAsNumber
                  setValue(
                    'timerSeconds',
                    Number.isFinite(minutes) ? Math.round(minutes * 60) : null,
                  )
                }}
              />
              <span className="text-muted-foreground text-sm">minutes</span>
            </div>
            <FieldDescription>
              Leave empty for no countdown timer.
            </FieldDescription>
            {errors.timerSeconds ? (
              <FieldError>{errors.timerSeconds}</FieldError>
            ) : null}
          </Field>
        </FieldGroup>
      </SettingsSection>

      <Separator />

      <SettingsSection
        title="Access and pricing"
        description="Choose whether learners can open this practice freely or need to purchase access."
      >
        <FieldGroup>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="settings-free">Free practice</FieldLabel>
              <FieldDescription>
                Learners can open this practice without purchasing access.
              </FieldDescription>
            </FieldContent>
            <Switch
              id="settings-free"
              checked={values.isFree}
              disabled={isSaving}
              onCheckedChange={(checked) => {
                setValue('isFree', checked)
                if (checked) setValue('priceVnd', 0)
              }}
            />
          </Field>
          {!values.isFree ? (
            <Field
              className="sm:max-w-sm"
              data-invalid={Boolean(errors.priceVnd)}
            >
              <FieldLabel htmlFor="settings-price">Price</FieldLabel>
              <div className="flex max-w-64 items-center gap-2">
                <Input
                  id="settings-price"
                  type="number"
                  min={1000}
                  step={1000}
                  value={values.priceVnd || ''}
                  disabled={isSaving}
                  aria-invalid={Boolean(errors.priceVnd)}
                  onChange={(event) =>
                    setValue(
                      'priceVnd',
                      Number.isFinite(event.target.valueAsNumber)
                        ? Math.max(0, Math.round(event.target.valueAsNumber))
                        : 0,
                    )
                  }
                />
                <span className="text-muted-foreground text-sm">VND</span>
              </div>
              {errors.priceVnd ? (
                <FieldError>{errors.priceVnd}</FieldError>
              ) : null}
            </Field>
          ) : null}
        </FieldGroup>
      </SettingsSection>
    </div>
  )
}
