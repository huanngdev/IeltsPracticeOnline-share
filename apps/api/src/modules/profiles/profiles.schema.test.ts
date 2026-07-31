import { describe, expect, test } from 'bun:test'

import { updateProfileSchema } from './profiles.schema'

describe('profile update validation', () => {
  test('trims allowed fields and accepts a nullable avatar', () => {
    expect(
      updateProfileSchema.parse({ name: '  Ada Student  ', image: null }),
    ).toEqual({
      name: 'Ada Student',
      image: null,
    })
  })

  test('requires HTTPS avatars', () => {
    expect(
      updateProfileSchema.safeParse({
        name: 'Ada Student',
        image: 'http://example.com/a.png',
      }).success,
    ).toBe(false)
  })

  test('rejects identity and authorization fields', () => {
    expect(
      updateProfileSchema.safeParse({
        name: 'Ada Student',
        email: 'changed@example.com',
        role: 'admin',
      }).success,
    ).toBe(false)
  })
})
