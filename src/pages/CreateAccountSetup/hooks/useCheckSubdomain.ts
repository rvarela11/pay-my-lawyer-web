import { useEffect, useRef, useState } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { useLocation } from 'react-router';
import { checkSubdomain } from '@/pages/CreateAccountSetup/data/checkSubdomain.ts';
import { SETUP_FIELDS } from '@/pages/CreateAccountSetup/fields.ts';

const CHECK_FAILED_MESSAGE =
  'We could not check your subdomain. Try again later.';
export const TAKEN_MESSAGE =
  'That subdomain is already taken. Enter a different one.';

// Asking whether the subdomain is free: whether a check is running, and the error if it failed.
export const useCheckSubdomain = () => {
  const { key } = useLocation();
  // Both belong to the visit to the screen they happened on, so another screen never shows them.
  const [checkingOn, setCheckingOn] = useState<string | null>(null);
  const [failedOn, setFailedOn] = useState<string | null>(null);
  // The visit that's open now, or null once the wizard is closed.
  const openKey = useRef<string | null>(null);

  // True when the subdomain is free. A taken one shows its error on the field. The field is read-only
  // while checking, so the name can't change; if the lawyer left the screen meanwhile, the answer is ignored.
  const check = async (form: UseFormReturn<FieldValues>): Promise<boolean> => {
    const subdomain: string = form.getValues(SETUP_FIELDS.subdomain).trim();
    // True once the lawyer has left this visit to the screen: gone elsewhere, closed the wizard,
    // or left and come back.
    const hasLeftScreen = () => openKey.current !== key;

    setCheckingOn(key);
    setFailedOn(null);

    try {
      const { body, status } = await checkSubdomain(subdomain);

      if (hasLeftScreen()) {
        return false;
      }

      if (status !== 200 || typeof body === 'string') {
        setFailedOn(key);
        return false;
      }

      if (!body.available) {
        form.setError(
          SETUP_FIELDS.subdomain,
          { message: TAKEN_MESSAGE },
          { shouldFocus: true },
        );
      }

      return body.available;
    } catch {
      if (!hasLeftScreen()) {
        setFailedOn(key);
      }

      return false;
    } finally {
      // Only this check's own visit: a newer one may be running on another.
      setCheckingOn((current) => (current === key ? null : current));
    }
  };

  useEffect(() => {
    openKey.current = key;

    return () => {
      openKey.current = null;
    };
  }, [key]);

  return {
    check,
    checkError: failedOn === key ? CHECK_FAILED_MESSAGE : null,
    isChecking: checkingOn === key,
  };
};
