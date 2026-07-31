import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import {
  updatePracticeSettings,
  type UpdatePracticeSettingsPayload,
} from '@/components/dashboard/manage-practices/practices-actions'
import type { ManagedPractice } from '@/components/dashboard/manage-practices/types'
import { practiceQueryKeys } from '@/hooks/use-practices'
import { getApiErrorMessage } from '@/lib/api-error'

const emptySettings: UpdatePracticeSettingsPayload = {
  title: '',
  description: '',
  difficulty: 'medium',
  readingModule: 'academic',
  isFree: true,
  priceVnd: 0,
  timerSeconds: 3600,
  status: 'draft',
}

function getSettings(practice?: ManagedPractice) {
  if (!practice) return emptySettings

  return {
    title: practice.title,
    description: practice.description,
    difficulty: practice.difficulty,
    readingModule: practice.readingModule,
    isFree: practice.isFree,
    priceVnd: practice.priceVnd,
    timerSeconds: practice.timerSeconds,
    status: practice.status,
  } satisfies UpdatePracticeSettingsPayload
}

export function usePracticeSettings(practice?: ManagedPractice) {
  const queryClient = useQueryClient()
  const [draft, setDraft] = useState<UpdatePracticeSettingsPayload | null>(null)
  const savedSettings = useMemo(() => getSettings(practice), [practice])
  const values = draft ?? savedSettings
  const errors = {
    title:
      values.title.trim().length < 2
        ? 'Use at least 2 characters.'
        : values.title.trim().length > 160
          ? 'Use 160 characters or fewer.'
          : null,
    description:
      values.description.trim().length > 1000
        ? 'Use 1,000 characters or fewer.'
        : null,
    priceVnd:
      !values.isFree && values.priceVnd <= 0
        ? 'Enter a price greater than zero.'
        : null,
    timerSeconds:
      values.timerSeconds !== null &&
      (values.timerSeconds < 60 || values.timerSeconds > 7200)
        ? 'Choose between 1 and 120 minutes.'
        : null,
  }
  const isValid = Object.values(errors).every((error) => error === null)
  const isDirty =
    practice !== undefined &&
    JSON.stringify(values) !== JSON.stringify(savedSettings)

  useEffect(() => {
    if (!isDirty) return

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isDirty])

  function setValue<Key extends keyof UpdatePracticeSettingsPayload>(
    key: Key,
    value: UpdatePracticeSettingsPayload[Key],
  ) {
    setDraft((current) => ({
      ...(current ?? savedSettings),
      [key]: value,
    }))
  }

  const mutation = useMutation({
    mutationFn: () =>
      updatePracticeSettings({
        practiceId: practice?.id ?? '',
        settings: values,
      }),
    onSuccess: (updatedPractice) => {
      queryClient.setQueryData(
        practiceQueryKeys.detail(updatedPractice.id),
        updatedPractice,
      )
      void queryClient.invalidateQueries({
        queryKey: practiceQueryKeys.lists(),
      })
      setDraft(null)
      toast.success(
        updatedPractice.status === 'published'
          ? 'Practice published.'
          : updatedPractice.status === 'archived'
            ? 'Practice archived.'
            : 'Practice settings saved.',
      )
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })

  return {
    values,
    errors,
    isValid,
    isDirty,
    isSaving: mutation.isPending,
    setValue,
    saveChanges: mutation.mutateAsync,
    discardChanges: () => setDraft(null),
  }
}

export type PracticeSettingsController = ReturnType<typeof usePracticeSettings>
