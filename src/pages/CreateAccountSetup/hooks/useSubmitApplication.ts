import { useState } from 'react';
import { useLocation } from 'react-router';
import {
  type ApplicationRequest,
  submitApplication,
} from '@/pages/CreateAccountSetup/data/submitApplication.ts';
import { PROVIDER_IDS } from '@/pages/CreateAccountSetup/ids.ts';

const APPLICATION_FAILED_MESSAGE =
  'We could not submit your application. Try again later.';
const PORTAL_FAILED_MESSAGE =
  'We could not create your portal. Try again later.';
const SUBDOMAIN_TAKEN_STATUS = 409;

// How a submit ended. subdomainTaken: another firm took the name since it was checked; nothing was saved.
export const SUBMIT_RESULTS = {
  failed: 'failed',
  sent: 'sent',
  subdomainTaken: 'subdomainTaken',
} as const;

export type SubmitResult = (typeof SUBMIT_RESULTS)[keyof typeof SUBMIT_RESULTS];

// Sending the application from Review, or Create portal for Set up payments later: whether it's on its
// way, and the error if it failed.
export const useSubmitApplication = () => {
  const { key } = useLocation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  // The error belongs to the visit it happened on: after Edit or Start over and back, it's gone.
  const [failure, setFailure] = useState<{
    key: string;
    message: string;
  } | null>(null);

  const submit = async (request: ApplicationRequest): Promise<SubmitResult> => {
    const failed = () => {
      setFailure({
        key,
        message:
          request.provider === PROVIDER_IDS.later
            ? PORTAL_FAILED_MESSAGE
            : APPLICATION_FAILED_MESSAGE,
      });

      return SUBMIT_RESULTS.failed;
    };

    setIsSubmitting(true);
    setFailure(null);

    try {
      const { status } = await submitApplication(request);

      if (status === SUBDOMAIN_TAKEN_STATUS) {
        return SUBMIT_RESULTS.subdomainTaken;
      }

      return status === 200 ? SUBMIT_RESULTS.sent : failed();
    } catch {
      return failed();
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    isSubmitting,
    submit,
    submitError: failure?.key === key ? failure.message : null,
  };
};
