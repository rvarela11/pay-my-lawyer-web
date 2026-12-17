import { Alert, Stack, Typography } from '@mui/material';
import { useEffect, useRef } from 'react';
import { useFormContext } from 'react-hook-form';
import { toOwnerRows } from '@/pages/CreateAccountSetup/components/owners/OwnersList/toOwnerRows.ts';
import { useSetupContext } from '@/pages/CreateAccountSetup/hooks/useSetupContext.ts';
import { getPortalAddress } from '@/pages/CreateAccountSetup/portalAddress.ts';
import { SCREENS } from '@/pages/CreateAccountSetup/steps.ts';
import type { SetupValues } from '@/pages/CreateAccountSetup/validation.ts';
import { formatAddress } from './formatReview.ts';
import { MaskedNumber } from './MaskedNumber/MaskedNumber.tsx';
import { OwnershipSplit } from './OwnershipSplit/OwnershipSplit.tsx';
import { ReviewDetail } from './ReviewDetail/ReviewDetail.tsx';
import { ReviewDetails } from './ReviewDetails/ReviewDetails.tsx';
import { ReviewPerson } from './ReviewPerson/ReviewPerson.tsx';
import styles from './ReviewScreen.module.css';
import { ReviewSection } from './ReviewSection/ReviewSection.tsx';

// Every answer from the setup form, read-only, one card per screen. Empty optional fields are left out.
export const ReviewScreen = () => {
  const { getValues } = useFormContext<SetupValues>();
  const { isSubmitting, submitError } = useSetupContext();
  const alertRef = useRef<HTMLDivElement>(null);
  const values = getValues();

  // The loading button is disabled while sending, which drops focus to <body>. After a failed submit,
  // move focus to the alert so keyboard and screen reader users hear it (WCAG 2.4.3). An effect, because
  // the alert only renders once the error is set.
  useEffect(() => {
    if (submitError) {
      alertRef.current?.focus();
    }
  }, [submitError]);

  return (
    <Stack spacing={4} useFlexGap>
      <Stack spacing={2} useFlexGap>
        <ReviewSection
          disabled={isSubmitting}
          editTo={SCREENS.subdomain.path}
          title='Subdomain'
        >
          <ReviewDetails>
            <ReviewDetail label='Portal address'>
              {getPortalAddress(values.subdomain)}
            </ReviewDetail>
          </ReviewDetails>
        </ReviewSection>
        <ReviewSection
          disabled={isSubmitting}
          editTo={SCREENS.business.path}
          title='Business details'
        >
          <ReviewDetails>
            <ReviewDetail label='Business type'>
              {values.businessType}
            </ReviewDetail>
            <ReviewDetail label='Legal business name'>
              {values.legalBusinessName}
            </ReviewDetail>
            {values.dba && (
              <ReviewDetail label='Doing business as'>
                {values.dba}
              </ReviewDetail>
            )}
            <ReviewDetail label='EIN'>
              <MaskedNumber mask='••-•••' value={values.ein} />
            </ReviewDetail>
            <ReviewDetail label='Address'>
              {formatAddress({
                city: values.city,
                line1: values.address1,
                line2: values.address2,
                state: values.state,
                zip: values.zip,
              })}
            </ReviewDetail>
            <ReviewDetail label='Phone'>{values.phone}</ReviewDetail>
            {values.website && (
              <ReviewDetail label='Website'>{values.website}</ReviewDetail>
            )}
          </ReviewDetails>
        </ReviewSection>
        <ReviewSection
          disabled={isSubmitting}
          editTo={SCREENS.about.path}
          title='About you'
        >
          <ReviewPerson email={values.email} person={values} />
        </ReviewSection>
        <ReviewSection
          disabled={isSubmitting}
          editTo={SCREENS.owners.path}
          title='Beneficial owners'
        >
          <Stack spacing={3} useFlexGap>
            {values.owners.length > 0 && (
              <Stack
                className={styles.owners}
                component='ul'
                role='list'
                spacing={3}
                useFlexGap
              >
                {values.owners.map((owner) => (
                  <li key={owner.id} className={styles.owner}>
                    <ReviewPerson person={owner} />
                  </li>
                ))}
              </Stack>
            )}
            <OwnershipSplit rows={toOwnerRows(values, values.owners)} />
          </Stack>
        </ReviewSection>
      </Stack>
      <Stack spacing={2} useFlexGap>
        {submitError && (
          <Alert ref={alertRef} severity='error' tabIndex={-1}>
            {submitError}
          </Alert>
        )}
        <Typography className={styles.statement} component='p' variant='body2'>
          By submitting, you confirm these answers are correct.
        </Typography>
      </Stack>
    </Stack>
  );
};
