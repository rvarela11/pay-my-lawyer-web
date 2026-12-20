import { useEffect, useRef, useState } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { useLocation } from 'react-router';
import { checkPortalAddress } from '@/pages/CreateAccountSetup/data/checkPortalAddress.ts';
import { SETUP_FIELDS } from '@/pages/CreateAccountSetup/fields.ts';
import { markTouched } from './useWizardNavigation/screenChecks.ts';

const CHECK_FAILED_MESSAGE =
  'We could not confirm your portal address is available. Try again later.';
const TAKEN_MESSAGE =
  'That portal address is already taken. Enter a different one.';

// Shows that another firm has the name. Marked touched too: a name sent with Enter never left the field,
// and onTouched only re-checks touched fields, so the error would stay while a new name is typed and vanish
// on the next click, moving the button out from under it.
export const setPortalAddressTaken = (
  form: UseFormReturn<FieldValues>,
  { focus }: { focus: boolean },
) => {
  markTouched(form, [SETUP_FIELDS.portalAddress]);
  form.setError(
    SETUP_FIELDS.portalAddress,
    { message: TAKEN_MESSAGE },
    { shouldFocus: focus },
  );
};

// Asking whether the portal address is free: whether a check is running, and the error if it failed.
export const useCheckPortalAddress = () => {
  const { key } = useLocation();
  // Both belong to the visit to the screen they happened on, so another screen never shows them.
  const [checkingOn, setCheckingOn] = useState<string | null>(null);
  const [failedOn, setFailedOn] = useState<string | null>(null);
  // The visit that's open now, or null once the wizard is closed.
  const openKey = useRef<string | null>(null);

  // True when the portal address is free. A taken one shows its error on the field. The field is read-only
  // while checking, so the name can't change; if the lawyer left the screen meanwhile, the answer is ignored.
  const check = async (form: UseFormReturn<FieldValues>): Promise<boolean> => {
    const portalAddress: string = form
      .getValues(SETUP_FIELDS.portalAddress)
      .trim();
    // True once the lawyer has left this visit to the screen: gone elsewhere, closed the wizard,
    // or left and come back.
    const hasLeftScreen = () => openKey.current !== key;

    setCheckingOn(key);
    setFailedOn(null);

    try {
      const { body, status } = await checkPortalAddress(portalAddress);

      if (hasLeftScreen()) {
        return false;
      }

      if (status !== 200 || typeof body === 'string') {
        setFailedOn(key);
        return false;
      }

      if (!body.available) {
        setPortalAddressTaken(form, { focus: true });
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
