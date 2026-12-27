import { z } from 'zod';
import { FIELDS } from './fields.ts';

export const forgotPasswordSchema = z.object({
  [FIELDS.email]: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .pipe(z.email('Enter a valid email')),
});

export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const FORGOT_PASSWORD_DEFAULTS = {
  [FIELDS.email]: '',
} satisfies ForgotPasswordValues;
