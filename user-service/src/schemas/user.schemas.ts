import { z } from 'zod';

// ── Reusable primitives ───────────────────────────────────────────────────────
const uuidParam = z.object({
  id: z.string().uuid({ message: 'id must be a valid UUID' }),
});

const nameField  = z.string().min(1, 'name is required').max(100, 'name too long').trim();
const emailField = z.string().email('email must be a valid email address').toLowerCase();

// ── Route schemas (validate body + params together) ───────────────────────────
export const createUserSchema = z.object({
  body: z.object({
    name:  nameField,
    email: emailField,
  }),
});

export const updateUserSchema = z.object({
  params: uuidParam,
  body: z
    .object({
      name:  nameField.optional(),
      email: emailField.optional(),
    })
    .refine((d) => d.name !== undefined || d.email !== undefined, {
      message: 'At least one of name or email must be provided',
    }),
});

export const idParamSchema = z.object({
  params: uuidParam,
});

// ── Inferred types ─────────────────────────────────────────────────────────────
export type CreateUserInput  = z.infer<typeof createUserSchema>['body'];
export type UpdateUserInput  = z.infer<typeof updateUserSchema>['body'];
