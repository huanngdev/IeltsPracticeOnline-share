import { describe, expect, test } from 'bun:test'

import {
  studentParamsSchema,
  updateStudentPracticeAccessSchema,
} from './students.schema'

describe('student practice access validation', () => {
  test('accepts an explicit boolean permission', () => {
    expect(
      updateStudentPracticeAccessSchema.parse({ canAccessPractices: true }),
    ).toEqual({ canAccessPractices: true })
  })

  test('rejects missing and coerced permissions', () => {
    expect(updateStudentPracticeAccessSchema.safeParse({}).success).toBe(false)
    expect(
      updateStudentPracticeAccessSchema.safeParse({
        canAccessPractices: 'true',
      }).success,
    ).toBe(false)
  })

  test('bounds student identifiers', () => {
    expect(
      studentParamsSchema.safeParse({ studentId: 'student-1' }).success,
    ).toBe(true)
    expect(studentParamsSchema.safeParse({ studentId: '' }).success).toBe(false)
    expect(
      studentParamsSchema.safeParse({ studentId: 'x'.repeat(256) }).success,
    ).toBe(false)
  })
})
