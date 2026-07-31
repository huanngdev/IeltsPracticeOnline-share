import { describe, expect, test } from 'bun:test'

import { canAccessStudentPractices } from './access-policy'

describe('student practice access', () => {
  test('denies students by default', () => {
    expect(canAccessStudentPractices('student', false)).toBe(false)
  })

  test('allows a student only after permission is granted', () => {
    expect(canAccessStudentPractices('student', true)).toBe(true)
  })

  test('keeps teacher and admin resource access', () => {
    expect(canAccessStudentPractices('teacher', false)).toBe(true)
    expect(canAccessStudentPractices('admin', false)).toBe(true)
  })

  test('denies missing and unknown roles', () => {
    expect(canAccessStudentPractices(null, true)).toBe(false)
    expect(canAccessStudentPractices('unknown', true)).toBe(false)
  })
})
