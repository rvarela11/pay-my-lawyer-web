export const FIELDS = {
  provider: 'provider',
} as const;

// The answers every payment path asks for, in the one setup form (Portal address, Business details,
// About you, Beneficial owners). Read by the field lists below while the module loads, so it comes first.
export const SETUP_FIELDS = {
  address1: 'address1',
  address2: 'address2',
  barNumber: 'barNumber',
  businessType: 'businessType',
  city: 'city',
  dateOfBirth: 'dateOfBirth',
  dba: 'dba',
  ein: 'ein',
  email: 'email',
  firstName: 'firstName',
  homeAddress1: 'homeAddress1',
  homeAddress2: 'homeAddress2',
  homeCity: 'homeCity',
  homeState: 'homeState',
  homeZip: 'homeZip',
  jobTitle: 'jobTitle',
  lastName: 'lastName',
  legalBusinessName: 'legalBusinessName',
  owners: 'owners',
  ownership: 'ownership',
  phone: 'phone',
  portalAddress: 'portalAddress',
  ssn: 'ssn',
  state: 'state',
  website: 'website',
  zip: 'zip',
} as const;

// Each screen's fields in on-screen order: Next checks them and focuses the first invalid one.
export const ABOUT_FIELDS = [
  SETUP_FIELDS.email,
  SETUP_FIELDS.firstName,
  SETUP_FIELDS.lastName,
  SETUP_FIELDS.jobTitle,
  SETUP_FIELDS.barNumber,
  SETUP_FIELDS.ownership,
  SETUP_FIELDS.dateOfBirth,
  SETUP_FIELDS.ssn,
  SETUP_FIELDS.homeAddress1,
  SETUP_FIELDS.homeAddress2,
  SETUP_FIELDS.homeCity,
  SETUP_FIELDS.homeState,
  SETUP_FIELDS.homeZip,
] as const;

export const BUSINESS_FIELDS = [
  SETUP_FIELDS.businessType,
  SETUP_FIELDS.legalBusinessName,
  SETUP_FIELDS.dba,
  SETUP_FIELDS.ein,
  SETUP_FIELDS.address1,
  SETUP_FIELDS.address2,
  SETUP_FIELDS.city,
  SETUP_FIELDS.state,
  SETUP_FIELDS.zip,
  SETUP_FIELDS.phone,
  SETUP_FIELDS.website,
] as const;

export const OWNERS_FIELDS = [SETUP_FIELDS.owners] as const;

export const PORTAL_ADDRESS_FIELDS = [SETUP_FIELDS.portalAddress] as const;
