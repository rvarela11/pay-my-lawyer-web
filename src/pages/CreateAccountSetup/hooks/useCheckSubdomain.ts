import { useEffect, useRef, useState } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { useLocation } from 'react-router';
import {
  checkSubdomain,
  SUBDOMAIN_REASONS,
} from '@/pages/CreateAccountSetup/data/checkSubdomain.ts';
import { SETUP_FIELDS } from '@/pages/CreateAccountSetup/fields.ts';

const CHECK_FAILED_MESSAGE =
  'We could not check your subdomain. Try again later.';
const RESERVED_MESSAGE = 'That subdomain is reserved. Enter a different one';
const TAKEN_MESSAGE = 'That subdomain is already taken. Enter a different one';

const getSubdomain = (form: UseFormReturn<FieldValues>): string =>
  form.getValues(SETUP_FIELDS.subdomain).trim();

// Asking whether the subdomain is free: whether a check is running, and the error if it failed.
export const useCheckSubdomain = () => {
  const { key } = useLocation();
  // Both belong to the visit to the screen they happened on, so another screen never shows them.
  const [checkingOn, setCheckingOn] = useState<string | null>(null);
  const [failedOn, setFailedOn] = useState<string | null>(null);
  // The visit that's open now, or null once the wizard is closed.
  const openKey = useRef<string | null>(null);

  // True when the subdomain is free. A taken or reserved one shows its error on the field. If the
  // lawyer changed the name or left the screen meanwhile, the answer is ignored.
  const check = async (form: UseFormReturn<FieldValues>): Promise<boolean> => {
    const subdomain = getSubdomain(form);
    const isOutdated = () =>
      openKey.current !== key || getSubdomain(form) !== subdomain;

    setCheckingOn(key);
    setFailedOn(null);

    try {
      const { body, status } = await checkSubdomain(subdomain);

      if (isOutdated()) {
        return false;
      }

      if (status !== 200 || typeof body === 'string') {
        setFailedOn(key);
        return false;
      }

      if (!body.available) {
        form.setError(
          SETUP_FIELDS.subdomain,
          {
            message:
              body.reason === SUBDOMAIN_REASONS.reserved
                ? RESERVED_MESSAGE
                : TAKEN_MESSAGE,
          },
          { shouldFocus: true },
        );
      }

      return body.available;
    } catch {
      if (!isOutdated()) {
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
