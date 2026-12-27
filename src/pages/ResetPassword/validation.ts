import { z } from 'zod';
import { FIELDS } from './fields.ts';

export const PASSWORD_MIN_LENGTH = 8;

export const resetPasswordSchema = z.object({
  [FIELDS.password]: z
    .string()
    .min(1, 'New password is required')
    .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`),
});

export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export const RESET_PASSWORD_DEFAULTS = {
  [FIELDS.password]: '',
} satisfies ResetPasswordValues;
