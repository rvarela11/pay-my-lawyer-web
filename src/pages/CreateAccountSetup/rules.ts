import dayjs, { type Dayjs } from 'dayjs';
import { z } from 'zod';
import { BUSINESS_TYPES } from '@/pages/CreateAccountSetup/components/form/BusinessTypeSelect/businessTypes.ts';
import { US_STATES } from '@/pages/CreateAccountSetup/components/form/StateSelect/usStates.ts';

// Rules shared by every provider's field set. Each starts empty, so nothing shows on load.
// Empty fields say "<Label> is required"; a wrong format says how to fix it ("Enter a …").
// Every check runs and the form shows a field's first message, so "is required" comes first.
// Lengths follow Usio's Enrollment API (https://enroll.usiopay.com/documentation/). The Bar Card number and the
// portal address are our own fields.

// Read by the rules below while the module loads, so they come first.
const atLeast = (min: number) => `Enter at least ${min} characters`;
const atMost = (max: number) => `Enter ${max} characters or fewer`;

// Optional fields accept nothing or real text, never spaces alone. It runs before .trim(),
// which would turn "   " into "", so it reads what was typed.
const notOnlySpaces = (value: string) => value === '' || value.trim() !== '';
const ONLY_SPACES = 'Enter text or leave this field empty';

// Reads the full list while the module loads, so it comes before STATE_RULE.
const STATE_CODES = US_STATES.map(({ code }) => code);

export const ADDRESS_LINE_2_RULE = z
  .string()
  .refine(notOnlySpaces, ONLY_SPACES)
  .trim()
  .max(50, atMost(50));

export const BAR_NUMBER_RULE = z
  .string()
  .trim()
  .min(1, 'Bar Card number is required')
  .max(40, atMost(40));

export const BUSINESS_ADDRESS_RULE = z
  .string()
  .trim()
  .min(1, 'Address is required')
  .min(2, atLeast(2))
  .max(50, atMost(50));

// '' is the unchosen default; the refine still rejects it.
export const BUSINESS_TYPE_RULE = z
  .enum(['', ...BUSINESS_TYPES], { error: 'Business type is required' })
  .refine((value) => value !== '', 'Business type is required');

export const CITY_RULE = z
  .string()
  .trim()
  .min(1, 'City is required')
  .min(2, atLeast(2))
  .max(38, atMost(38));

// Optional, but 2 to 50 characters once filled in.
export const DBA_RULE = z
  .string()
  .refine(notOnlySpaces, ONLY_SPACES)
  .trim()
  .refine((value) => !value || value.length >= 2, atLeast(2))
  .max(50, atMost(50));

// Checked in order: empty, then a real date, then 18 or older (a birthday today counts).
// An unfinished date reaches the form as null, like an empty one, so one message covers both.
export const DATE_OF_BIRTH_RULE = z
  .custom<Dayjs | null>()
  .refine((value) => value != null, 'Enter full date of birth')
  .refine((value) => !!value?.isValid(), 'Enter a real date of birth')
  .refine(
    (value) => !value?.isAfter(dayjs().subtract(18, 'year'), 'day'),
    'Must be 18 or older',
  );

export const EIN_RULE = z
  .string()
  .min(1, 'EIN is required')
  .refine((value) => digitCount(value) === 9, 'Enter a 9-digit EIN');

export const EMAIL_RULE = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .pipe(z.email('Enter a valid email').max(50, atMost(50)));

export const FIRST_NAME_RULE = z
  .string()
  .trim()
  .min(1, 'First name is required')
  .min(2, atLeast(2))
  .max(50, atMost(50));

export const HOME_ADDRESS_RULE = z
  .string()
  .trim()
  .min(1, 'Home address is required')
  .min(2, atLeast(2))
  .max(50, atMost(50));

export const JOB_TITLE_RULE = z
  .string()
  .trim()
  .min(1, 'Job title is required')
  .max(50, atMost(50));

export const LAST_NAME_RULE = z
  .string()
  .trim()
  .min(1, 'Last name is required')
  .min(2, atLeast(2))
  .max(50, atMost(50));

export const LEGAL_BUSINESS_NAME_RULE = z
  .string()
  .trim()
  .min(1, 'Legal business name is required')
  .min(5, atLeast(5))
  .max(50, atMost(50));

// The owner dialog's Bar Card number is optional.
export const OPTIONAL_BAR_NUMBER_RULE = z
  .string()
  .refine(notOnlySpaces, ONLY_SPACES)
  .trim()
  .max(40, atMost(40));

export const OWNERSHIP_RULE = z
  .string()
  .trim()
  .min(1, 'Ownership is required')
  .refine(
    (value) =>
      /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 100,
    'Enter a percentage from 1 to 100',
  );

export const PHONE_RULE = z
  .string()
  .min(1, 'Phone is required')
  .refine((value) => digitCount(value) === 10, 'Enter a 10-digit phone number');

// The first part of the firm's portal address, like biglaw in biglaw.paymylawyer.cc. 63 is the longest a part of
// a web address can be.
export const PORTAL_ADDRESS_RULE = z
  .string()
  .trim()
  .min(1, 'Portal address is required')
  .min(3, atLeast(3))
  .max(63, atMost(63))
  .regex(/^[a-z0-9-]+$/, 'Enter only lowercase letters, numbers and hyphens')
  .regex(
    /^[^-].*[^-]$/,
    'Enter a portal address that starts and ends with a letter or number',
  );

// Dashes and spaces are fine; the SSN needs exactly 9 digits.
export const SSN_RULE = z
  .string()
  .min(1, 'SSN is required')
  .refine(
    (value) => /^[\d\s-]+$/.test(value) && digitCount(value) === 9,
    'Enter a 9-digit SSN',
  );

export const STATE_RULE = z
  .enum(['', ...STATE_CODES], { error: 'State is required' })
  .refine((value) => value !== '', 'State is required');

export const WEBSITE_RULE = z
  .string()
  .refine(notOnlySpaces, ONLY_SPACES)
  .max(50, atMost(50))
  .refine(
    // Optional. With or without http(s)://, then a domain like yourfirm.com and an optional path.
    (value) =>
      !value.trim() ||
      /^(https?:\/\/)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(value.trim()),
    'Enter a web address, like https://yourfirm.com',
  );

export const ZIP_RULE = z
  .string()
  .trim()
  .min(1, 'ZIP code is required')
  .regex(/^\d{5}$/, 'Enter a 5-digit ZIP code');

// Called only while validating, after the module has loaded.
const digitCount = (value: string) => value.replace(/\D/g, '').length;
