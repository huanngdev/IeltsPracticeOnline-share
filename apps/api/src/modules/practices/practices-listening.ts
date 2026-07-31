export type ListeningPublishContent = {
  audioSource: unknown | null
  sections: Array<{
    questionGroups: Array<{
      questions: Array<{ answer: string }>
    }>
  }>
}

export function assertListeningContentPublishable(
  content: ListeningPublishContent,
  questionPoints: readonly number[],
) {
  const answers = content.sections.flatMap((section) =>
    section.questionGroups.flatMap((group) =>
      group.questions.map((question) => question.answer.trim()),
    ),
  )

  if (content.sections.length !== 4 || answers.length !== 40) {
    throw new Error(
      'Listening practices require four parts and exactly 40 questions',
    )
  }
  if (answers.some((answer) => !answer)) {
    throw new Error('Complete every answer key before publishing')
  }
  if (!content.audioSource) {
    throw new Error('Add the Listening audio file before publishing')
  }
  if (
    questionPoints.length !== 40 ||
    questionPoints.some((points) => points !== 1)
  ) {
    throw new Error('Listening questions must be worth one point each')
  }
}
