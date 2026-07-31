import { z } from 'zod'

export const studentProfileParamsSchema = z.object({
  studentId: z.string().trim().min(1).max(128),
})

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    image: z
      .union([
        z.url().refine((value) => value.startsWith('https://')),
        z.null(),
      ])
      .optional(),
  })
  .strict()

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
