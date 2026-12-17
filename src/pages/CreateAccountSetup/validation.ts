import { z } from 'zod';
import {
  checkOwnersTotal,
  OWNERS_RULE,
} from './components/owners/OwnerDialog/validation.ts';
import { FIELDS, SETUP_FIELDS } from './fields.ts';
import { PROVIDER_IDS } from './ids.ts';
import {
  ADDRESS_LINE_2_RULE,
  BAR_NUMBER_RULE,
  BUSINESS_ADDRESS_RULE,
  BUSINESS_TYPE_RULE,
  CITY_RULE,
  DATE_OF_BIRTH_RULE,
  DBA_RULE,
  EIN_RULE,
  EMAIL_RULE,
  FIRST_NAME_RULE,
  HOME_ADDRESS_RULE,
  JOB_TITLE_RULE,
  LAST_NAME_RULE,
  LEGAL_BUSINESS_NAME_RULE,
  OWNERSHIP_RULE,
  PHONE_RULE,
  SSN_RULE,
  STATE_RULE,
  SUBDOMAIN_RULE,
  WEBSITE_RULE,
  ZIP_RULE,
} from './rules.ts';

const PROVIDER_REQUIRED_MESSAGE = 'Choose how you want to get paid';

// The provider choice has its own small form. '' is the unchosen default; the refine still rejects it.
export const providerSchema = z.object({
  [FIELDS.provider]: z
    .enum(['', ...Object.values(PROVIDER_IDS)], {
      error: PROVIDER_REQUIRED_MESSAGE,
    })
    .refine((value) => value !== '', PROVIDER_REQUIRED_MESSAGE),
});

export type ProviderValues = z.input<typeof providerSchema>;

export const PROVIDER_DEFAULTS = {
  [FIELDS.provider]: '',
} satisfies ProviderValues;

// The answers every payment path asks for (Subdomain, Business details, About you, Beneficial
// owners), in one form. Set up payments later only asks for the subdomain.
export const setupSchema = z
  .object({
    [SETUP_FIELDS.address1]: BUSINESS_ADDRESS_RULE,
    [SETUP_FIELDS.address2]: ADDRESS_LINE_2_RULE,
    [SETUP_FIELDS.barNumber]: BAR_NUMBER_RULE,
    [SETUP_FIELDS.businessType]: BUSINESS_TYPE_RULE,
    [SETUP_FIELDS.city]: CITY_RULE,
    [SETUP_FIELDS.dateOfBirth]: DATE_OF_BIRTH_RULE,
    [SETUP_FIELDS.dba]: DBA_RULE,
    [SETUP_FIELDS.ein]: EIN_RULE,
    [SETUP_FIELDS.email]: EMAIL_RULE,
    [SETUP_FIELDS.firstName]: FIRST_NAME_RULE,
    [SETUP_FIELDS.homeAddress1]: HOME_ADDRESS_RULE,
    [SETUP_FIELDS.homeAddress2]: ADDRESS_LINE_2_RULE,
    [SETUP_FIELDS.homeCity]: CITY_RULE,
    [SETUP_FIELDS.homeState]: STATE_RULE,
    [SETUP_FIELDS.homeZip]: ZIP_RULE,
    [SETUP_FIELDS.jobTitle]: JOB_TITLE_RULE,
    [SETUP_FIELDS.lastName]: LAST_NAME_RULE,
    [SETUP_FIELDS.legalBusinessName]: LEGAL_BUSINESS_NAME_RULE,
    [SETUP_FIELDS.owners]: OWNERS_RULE,
    [SETUP_FIELDS.ownership]: OWNERSHIP_RULE,
    [SETUP_FIELDS.phone]: PHONE_RULE,
    [SETUP_FIELDS.ssn]: SSN_RULE,
    [SETUP_FIELDS.state]: STATE_RULE,
    [SETUP_FIELDS.subdomain]: SUBDOMAIN_RULE,
    [SETUP_FIELDS.website]: WEBSITE_RULE,
    [SETUP_FIELDS.zip]: ZIP_RULE,
  })
  .superRefine(checkOwnersTotal);

// The form holds the input: empty choices are '' and an empty date is null.
export type SetupValues = z.input<typeof setupSchema>;

export const SETUP_DEFAULTS = {
  [SETUP_FIELDS.address1]: '',
  [SETUP_FIELDS.address2]: '',
  [SETUP_FIELDS.barNumber]: '',
  [SETUP_FIELDS.businessType]: '',
  [SETUP_FIELDS.city]: '',
  [SETUP_FIELDS.dateOfBirth]: null,
  [SETUP_FIELDS.dba]: '',
  [SETUP_FIELDS.ein]: '',
  [SETUP_FIELDS.email]: '',
  [SETUP_FIELDS.firstName]: '',
  [SETUP_FIELDS.homeAddress1]: '',
  [SETUP_FIELDS.homeAddress2]: '',
  [SETUP_FIELDS.homeCity]: '',
  [SETUP_FIELDS.homeState]: '',
  [SETUP_FIELDS.homeZip]: '',
  [SETUP_FIELDS.jobTitle]: '',
  [SETUP_FIELDS.lastName]: '',
  [SETUP_FIELDS.legalBusinessName]: '',
  [SETUP_FIELDS.owners]: [],
  [SETUP_FIELDS.ownership]: '',
  [SETUP_FIELDS.phone]: '',
  [SETUP_FIELDS.ssn]: '',
  [SETUP_FIELDS.state]: '',
  [SETUP_FIELDS.subdomain]: '',
  [SETUP_FIELDS.website]: '',
  [SETUP_FIELDS.zip]: '',
} satisfies SetupValues;
