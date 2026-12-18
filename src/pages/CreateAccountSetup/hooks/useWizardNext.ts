import {
  isPaymentProvider,
  ORIGINS,
} from '@/pages/CreateAccountSetup/data/submitApplication.ts';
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
import { setupSchema } from '@/pages/CreateAccountSetup/validation.ts';
import { useCheckSubdomain } from './useCheckSubdomain.ts';
import type { useSetupForms } from './useSetupForms.ts';
import { useSubmitApplication } from './useSubmitApplication.ts';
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

// What Next does on this screen (or Back to review, or Submit application on Review): check its answers,
// then decide which screen to open. Opening it is useWizardNavigation's job.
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

    if (
      screen === SCREEN_IDS.subdomain &&
      !(await check(forms.getForm(screen)))
    ) {
      return;
    }

    if (screen === SCREEN_IDS.review) {
      await submitApplication(screen);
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

  // Review's Next: send the answers, then open the next screen and lock them.
  const submitApplication = async (current: ScreenId) => {
    if (isSubmitting || !isPaymentProvider(provider)) {
      return;
    }

    // Review can be reopened with the browser's Back button after an earlier screen was broken, so
    // check every screen again before sending.
    const order = getScreenOrder(provider);
    const failing = await findFirstFailingScreen(
      forms.getForm(current),
      order.slice(0, order.indexOf(SCREEN_IDS.review)),
    );

    if (failing) {
      await goToScreen(failing);
      return;
    }

    const sent = await submit({
      // Through the schema, so the answers are typed and sent the way they were checked (trimmed).
      // Every screen passed above, so parse() does not throw.
      answers: setupSchema.parse(forms.getForm(current).getValues()),
      origin: ORIGINS.landing,
      provider,
    });

    if (sent) {
      await goToNextScreen(current, { submitted: true });
    }
  };

  return {
    handleNext,
    isSubmitting: isChecking || isSubmitting,
    submitError: checkError ?? submitError,
  };
};
