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
} from '@/pages/CreateAccountSetup/steps.ts';
import { setSubdomainTaken, useCheckSubdomain } from './useCheckSubdomain.ts';
import type { useSetupForms } from './useSetupForms.ts';
import {
  SUBMIT_RESULTS,
  useSubmitApplication,
} from './useSubmitApplication.ts';
import {
  checkScreen,
  findFirstFailingScreen,
} from './useWizardNavigation/screenChecks.ts';
import {
  getScreensBeforeReview,
  getSubmitScreen,
} from './useWizardNavigation/screenOrder.ts';
import type { useWizardNavigation } from './useWizardNavigation/useWizardNavigation.ts';

type Options = {
  forms: ReturnType<typeof useSetupForms>;
  provider: Provider | null;
  screen: ScreenId | null;
  wizardNavigation: ReturnType<typeof useWizardNavigation>;
};

// What Next does on this screen (or Back to review, Submit application on Review, or Create portal on Set up
// payments later's Subdomain): check its answers, then decide which screen to open. Opening it is
// useWizardNavigation's job.
export const useWizardNext = ({
  forms,
  provider,
  screen,
  wizardNavigation,
}: Options) => {
  const { check, checkError, isChecking } = useCheckSubdomain();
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

    // Review, or Subdomain on Set up payments later, where the request itself says if the name is taken.
    if (provider && screen === getSubmitScreen(provider)) {
      await submitApplication(screen);
      return;
    }

    // Usio's Subdomain: the name is checked before the long screens.
    if (
      screen === SCREEN_IDS.subdomain &&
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

  // Sends what the path collected (every answer, or only the subdomain for Set up payments later). It ends
  // in one of four places: an earlier screen broke (it opens, nothing is sent); sent (Portal, and what was
  // sent locks); taken (Subdomain with the error); failed (this screen, with the alert).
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
    } else if (result === SUBMIT_RESULTS.subdomainTaken) {
      // Another firm took the name since it was checked: show it on the Subdomain field, with every other
      // answer kept. From Review, goToScreen opens Subdomain without re-checking its fields, which would
      // clear the error.
      const isOnSubdomain = current === SCREEN_IDS.subdomain;

      setSubdomainTaken(forms.getForm(current), { focus: isOnSubdomain });

      if (!isOnSubdomain) {
        await goToScreen(SCREEN_IDS.subdomain);
      }
    }
  };

  return {
    handleNext,
    isSubmitting: isChecking || isSubmitting,
    submitError: checkError ?? submitError,
  };
};
