import { useState } from 'react'
import { toast } from 'sonner'

import type {
  PracticeDifficulty,
  PracticeSkill,
} from '@/components/dashboard/manage-practices/types'
import { useCreatePracticeMutation } from '@/hooks/use-practices'
import { getApiErrorMessage } from '@/lib/api-error'

const defaultDescription =
  'New IELTS practice draft. Add sections, questions, answer keys, and review notes before publishing.'

export function useCreatePractice() {
  const createPractice = useCreatePracticeMutation()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [skill, setSkill] = useState<PracticeSkill>('reading')
  const [difficulty, setDifficulty] =
    useState<PracticeDifficulty>('medium')
  const [description, setDescription] = useState('')

  function resetForm() {
    setTitle('')
    setSkill('reading')
    setDifficulty('medium')
    setDescription('')
  }

  function handleOpenChange(nextOpen: boolean) {
    if (createPractice.isPending) return
    setOpen(nextOpen)
    if (!nextOpen) resetForm()
  }

  async function handleCreate() {
    const trimmedTitle = title.trim()
    if (!trimmedTitle || createPractice.isPending) return

    try {
      await createPractice.mutateAsync({
        title: trimmedTitle,
        description: description.trim() || defaultDescription,
        skill,
        difficulty,
      })
      toast.success('Practice draft created.')
      resetForm()
      setOpen(false)
    } catch (error) {
      toast.error(getApiErrorMessage(error))
    }
  }

  return {
    open,
    title,
    skill,
    difficulty,
    description,
    isCreating: createPractice.isPending,
    canCreate: title.trim().length > 0 && !createPractice.isPending,
    setTitle,
    setSkill,
    setDifficulty,
    setDescription,
    handleOpenChange,
    handleCreate,
  }
}
