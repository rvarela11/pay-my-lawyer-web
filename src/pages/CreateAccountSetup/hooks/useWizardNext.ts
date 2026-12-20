import { buildApplicationRequest } from '@/pages/CreateAccountSetup/data/submitApplication.ts';
import { FIELDS } from '@/pages/CreateAccountSetup/fields.ts';
import {
  type Provider,
  SCREEN_IDS,
  type ScreenId,
} from '@/pages/CreateAccountSetup/ids.ts';
import {
  getScreenOrder,
  isProvider,
  SUBMIT_SCREENS,
} from '@/pages/CreateAccountSetup/steps.ts';
import {
  setPortalAddressTaken,
  useCheckPortalAddress,
} from './useCheckPortalAddress.ts';
import type { useSetupForms } from './useSetupForms.ts';
import {
  SUBMIT_RESULTS,
  useSubmitApplication,
} from './useSubmitApplication.ts';
import {
  checkScreen,
  findFirstFailingScreen,
} from './useWizardNavigation/screenChecks.ts';
import { getScreensBeforeReview } from './useWizardNavigation/screenOrder.ts';
import type { useWizardNavigation } from './useWizardNavigation/useWizardNavigation.ts';

type Options = {
  forms: ReturnType<typeof useSetupForms>;
  provider: Provider | null;
  screen: ScreenId | null;
  wizardNavigation: ReturnType<typeof useWizardNavigation>;
};

// Decides what the Next button does on each screen: move on, go back to Review, or send the application.
// useWizardNavigation does the moving.
export const useWizardNext = ({
  forms,
  provider,
  screen,
  wizardNavigation,
}: Options) => {
  const { check, checkError, isChecking } = useCheckPortalAddress();
  const { isSubmitting, submit, submitError } = useSubmitApplication();
  const { goToFirstScreen, goToNextScreen, goToScreen, returnsToReview } =
    wizardNavigation;

  const handleNext = async () => {
    if (
      !screen ||
      isChecking ||
      !(await checkScreen(forms.getForm(screen), screen, { focus: true }))
    ) {
      return;
    }

    if (screen === SCREEN_IDS.provider) {
      const chosen = forms.providerForm.getValues(FIELDS.provider);

      if (isProvider(chosen)) {
        await goToFirstScreen(chosen);
      }

      return;
    }

    // The screen before Portal sends the application.
    if (provider && screen === SUBMIT_SCREENS[provider]) {
      await submitApplication(screen);
      return;
    }

    // On any other Portal address screen, check that the name is free before going on.
    if (
      screen === SCREEN_IDS.portalAddress &&
      !(await check(forms.getForm(screen)))
    ) {
      return;
    }

    // An edit can break a later screen (raising your share can push the owners' total over 100%), so
    // check every screen up to Review and open the first that now fails.
    if (provider && returnsToReview) {
      const failing = await findFirstFailingScreen(
        forms.getForm(screen),
        getScreensBeforeReview(provider, screen),
      );

      await goToScreen(failing ?? SCREEN_IDS.review);
      return;
    }

    await goToNextScreen(screen);
  };

  // Sends what the path collected, then opens the screen that fits the result:
  // - an earlier screen fails: that screen, and nothing is sent
  // - sent: the next screen, with the sent answers locked
  // - name taken: Portal address, with the error on the field
  // - failed: stays here, with the alert
  const submitApplication = async (current: ScreenId) => {
    if (isSubmitting || !provider) {
      return;
    }

    // Review can be reopened with the browser's Back button after an earlier screen was broken, so
    // check every screen before this one again.
    const order = getScreenOrder(provider);
    const failing = await findFirstFailingScreen(
      forms.getForm(current),
      order.slice(0, order.indexOf(current)),
    );

    if (failing) {
      await goToScreen(failing);
      return;
    }

    const result = await submit(
      buildApplicationRequest(provider, forms.getForm(current).getValues()),
    );

    if (result === SUBMIT_RESULTS.sent) {
      await goToNextScreen(current, { submitted: true });
    } else if (result === SUBMIT_RESULTS.portalAddressTaken) {
      // Another firm took the name since it was checked: show it on the Portal address field, with every other
      // answer kept. From Review, goToScreen opens Portal address without re-checking its fields, which would
      // clear the error.
      const isOnPortalAddress = current === SCREEN_IDS.portalAddress;

      setPortalAddressTaken(forms.getForm(current), {
        focus: isOnPortalAddress,
      });

      if (!isOnPortalAddress) {
        await goToScreen(SCREEN_IDS.portalAddress);
      }
    }
  };

  return {
    handleNext,
    isSubmitting: isChecking || isSubmitting,
    submitError: checkError ?? submitError,
  };
};
