import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import {
  type ApplicationRequest,
  submitApplication,
} from '@/pages/CreateAccountSetup/data/submitApplication.ts';
import { PROVIDER_IDS } from '@/pages/CreateAccountSetup/ids.ts';

const APPLICATION_FAILED_MESSAGE =
  'We could not submit your application. Try again later.';
const PORTAL_ADDRESS_TAKEN_STATUS = 409;
const PORTAL_FAILED_MESSAGE =
  'We could not create your portal. Try again later.';

// How a submit ended. portalAddressTaken: another firm took the name since it was checked; nothing was
// saved.
export const SUBMIT_RESULTS = {
  failed: 'failed',
  portalAddressTaken: 'portalAddressTaken',
  sent: 'sent',
} as const;

export type SubmitResult = (typeof SUBMIT_RESULTS)[keyof typeof SUBMIT_RESULTS];

// Sending the application: whether it's on its way, and the error if it failed. The result is null when
// the lawyer left the screen while it was on its way, so nothing acts on it.
export const useSubmitApplication = () => {
  const { key } = useLocation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  // The error belongs to the visit it happened on: after Edit or Start over and back, it's gone.
  const [failure, setFailure] = useState<{
    key: string;
    message: string;
  } | null>(null);
  // The visit that's open now, or null once the wizard is closed.
  const openKey = useRef<string | null>(null);

  const submit = async (
    request: ApplicationRequest,
  ): Promise<SubmitResult | null> => {
    // True once the lawyer has left this visit to the screen: gone elsewhere, closed the wizard, or left
    // and come back.
    const hasLeftScreen = () => openKey.current !== key;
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

      if (hasLeftScreen()) {
        return null;
      }

      if (status === PORTAL_ADDRESS_TAKEN_STATUS) {
        return SUBMIT_RESULTS.portalAddressTaken;
      }

      return status === 200 ? SUBMIT_RESULTS.sent : failed();
    } catch {
      return hasLeftScreen() ? null : failed();
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    openKey.current = key;

    return () => {
      openKey.current = null;
    };
  }, [key]);

  return {
    isSubmitting,
    submit,
    submitError: failure?.key === key ? failure.message : null,
  };
};
