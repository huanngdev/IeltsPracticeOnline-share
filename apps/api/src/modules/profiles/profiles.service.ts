import { desc, eq, inArray } from 'drizzle-orm'

import { practice, practiceAttempt, user } from '@repo/db'

import { getDb } from '../../infra/db'
import { auth } from '../../lib/auth'

import {
  buildStudentProfileData,
  buildTeacherProfileData,
  type ProfileAttemptRow,
} from './profiles.calculations'
import {
  invalidateProfileCache,
  readThroughProfileCache,
} from './profiles.cache'
import type { UpdateProfileInput } from './profiles.schema'

function toIdentity(foundUser: typeof user.$inferSelect) {
  return {
    id: foundUser.id,
    name: foundUser.name,
    email: foundUser.email,
    image: foundUser.image,
    role: foundUser.role,
    emailVerified: foundUser.emailVerified,
    joinedAt: foundUser.createdAt.getTime(),
    updatedAt: foundUser.updatedAt.getTime(),
  }
}

async function loadUser(userId: string) {
  const [foundUser] = await getDb()
    .select()
    .from(user)
    .where(eq(user.id, userId))
    .limit(1)
  return foundUser ?? null
}

async function loadAttemptRowsForStudent(userId: string) {
  return getDb()
    .select({
      id: practiceAttempt.id,
      userId: practiceAttempt.userId,
      practiceId: practiceAttempt.practiceId,
      practiceTitle: practice.title,
      skill: practice.skill,
      status: practiceAttempt.status,
      startedAt: practiceAttempt.startedAt,
      submittedAt: practiceAttempt.submittedAt,
      durationSeconds: practiceAttempt.durationSeconds,
      resultSnapshot: practiceAttempt.resultSnapshot,
    })
    .from(practiceAttempt)
    .innerJoin(practice, eq(practice.id, practiceAttempt.practiceId))
    .where(eq(practiceAttempt.userId, userId))
    .orderBy(desc(practiceAttempt.startedAt))
}

async function loadTeacherData(userId: string) {
  const practices = await getDb()
    .select({
      id: practice.id,
      title: practice.title,
      skill: practice.skill,
      status: practice.status,
      createdAt: practice.createdAt,
    })
    .from(practice)
    .where(eq(practice.createdBy, userId))
    .orderBy(desc(practice.createdAt))

  if (!practices.length) return { practices, attempts: [] }
  const attempts = await getDb()
    .select({
      id: practiceAttempt.id,
      userId: practiceAttempt.userId,
      practiceId: practiceAttempt.practiceId,
      practiceTitle: practice.title,
      skill: practice.skill,
      status: practiceAttempt.status,
      startedAt: practiceAttempt.startedAt,
      submittedAt: practiceAttempt.submittedAt,
      durationSeconds: practiceAttempt.durationSeconds,
      resultSnapshot: practiceAttempt.resultSnapshot,
    })
    .from(practiceAttempt)
    .innerJoin(practice, eq(practice.id, practiceAttempt.practiceId))
    .where(
      inArray(
        practiceAttempt.practiceId,
        practices.map((item) => item.id),
      ),
    )
    .orderBy(desc(practiceAttempt.startedAt))
  return { practices, attempts }
}

export async function getProfile(userId: string, requireStudent = false) {
  return readThroughProfileCache(userId, async () => {
    const foundUser = await loadUser(userId)
    if (!foundUser || (requireStudent && foundUser.role !== 'student')) {
      throw new Error('Student profile was not found')
    }

    const identity = toIdentity(foundUser)
    if (foundUser.role === 'student') {
      const rows = await loadAttemptRowsForStudent(userId)
      return {
        identity,
        ...buildStudentProfileData(rows as ProfileAttemptRow[]),
      }
    }

    const { practices, attempts } = await loadTeacherData(userId)
    return {
      identity,
      ...buildTeacherProfileData(practices, attempts as ProfileAttemptRow[]),
    }
  })
}

export async function updateCurrentProfile(
  headers: Headers,
  userId: string,
  input: UpdateProfileInput,
) {
  const result = await auth.api.updateUser({
    headers,
    returnHeaders: true,
    body: {
      name: input.name,
      ...(input.image !== undefined ? { image: input.image } : {}),
    },
  })
  await invalidateProfileCache([userId])
  return { profile: await getProfile(userId), headers: result.headers }
}

export async function invalidateProfilesForPractice(
  practiceId: string,
  studentUserId?: string,
) {
  const [owner, students] = await Promise.all([
    getDb()
      .select({ userId: practice.createdBy })
      .from(practice)
      .where(eq(practice.id, practiceId))
      .limit(1),
    studentUserId
      ? Promise.resolve([{ userId: studentUserId }])
      : getDb()
          .selectDistinct({ userId: practiceAttempt.userId })
          .from(practiceAttempt)
          .where(eq(practiceAttempt.practiceId, practiceId)),
  ])
  await invalidateProfileCache([
    ...owner.map((item) => item.userId),
    ...students.map((item) => item.userId),
  ])
}
