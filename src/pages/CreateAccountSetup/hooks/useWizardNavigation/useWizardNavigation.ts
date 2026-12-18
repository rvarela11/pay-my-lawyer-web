import { useNavigate } from 'react-router';
import {
  type ApplicationRequest,
  isPaymentProvider,
  ORIGINS,
} from '@/pages/CreateAccountSetup/data/submitApplication.ts';
import { FIELDS, SETUP_FIELDS } from '@/pages/CreateAccountSetup/fields.ts';
import { SCREEN_IDS, type ScreenId } from '@/pages/CreateAccountSetup/ids.ts';
import {
  getScreenOrder,
  isProvider,
  SCREENS,
} from '@/pages/CreateAccountSetup/steps.ts';
import { setupSchema } from '@/pages/CreateAccountSetup/validation.ts';
import { TAKEN_MESSAGE, useCheckSubdomain } from '../useCheckSubdomain.ts';
import type { useSetupForms } from '../useSetupForms.ts';
import type { useSetupProgress } from '../useSetupProgress.ts';
import {
  SUBMIT_RESULTS,
  useSubmitApplication,
} from '../useSubmitApplication.ts';
import { checkScreen, refreshErrors } from './screenChecks.ts';
import {
  getNextScreen,
  getScreensBeforeReview,
  getScreenState,
  getSubmitScreen,
} from './screenOrder.ts';

type Options = {
  forms: ReturnType<typeof useSetupForms>;
  progress: ReturnType<typeof useSetupProgress>;
  screen: ScreenId | null;
};

// Moving through the wizard: which screens are reachable, Next (or Back to review, Submit application on
// Review, or Create portal on Set up payments later's Subdomain) and Back.
export const useWizardNavigation = ({ forms, progress, screen }: Options) => {
  const navigate = useNavigate();
  const { check, checkError, isChecking } = useCheckSubdomain();
  const { isSubmitting, submit, submitError } = useSubmitApplication();
  const { furthest, markSubmitted, provider, saveProgress, submitted } =
    progress;

  const { isReachable, previous, returnsToReview } = getScreenState({
    furthest,
    provider,
    screen,
    submitted,
  });

  // An edit can break a later screen (raising your share can push the owners' total over 100%), so
  // check every screen up to Review and open the first that now fails.
  const goBackToReview = async (current: ScreenId) => {
    if (!provider) {
      return;
    }

    if (
      !(await openFirstFailing(
        current,
        getScreensBeforeReview(provider, current),
      ))
    ) {
      await navigate(SCREENS.review.path);
    }
  };

  // Opens the first of these screens whose answers fail, and says whether it found one.
  const openFirstFailing = async (
    current: ScreenId,
    screens: ScreenId[],
  ): Promise<boolean> => {
    const form = forms.getForm(current);

    for (const id of screens) {
      if (!(await checkScreen(form, id, { focus: false }))) {
        await navigate(SCREENS[id].path);
        return true;
      }
    }

    return false;
  };

  // submitted: the application was just sent, so the lock starts as the next screen opens (any earlier
  // and Review would close while it's still showing).
  const goForward = async (
    current: ScreenId,
    { submitted: justSubmitted = false } = {},
  ) => {
    let nextProvider = provider;
    let nextFurthest = furthest;

    if (current === SCREEN_IDS.provider) {
      const chosen = forms.providerForm.getValues(FIELDS.provider);

      if (!isProvider(chosen)) {
        return;
      }

      if (chosen !== provider) {
        nextProvider = chosen;
        nextFurthest = getScreenOrder(chosen)[0];
      }
    }

    if (!nextProvider) {
      return;
    }

    const next = getNextScreen(nextProvider, current);

    if (!next) {
      return;
    }

    const nextOrder = getScreenOrder(nextProvider);

    if (nextOrder.indexOf(next) > nextOrder.indexOf(nextFurthest)) {
      nextFurthest = next;
    }

    await refreshErrors(forms.getForm(next), next);

    if (justSubmitted) {
      markSubmitted();
    }

    saveProgress({ furthest: nextFurthest, provider: nextProvider });
    await navigate(SCREENS[next].path);
  };

  // Another firm took the name since it was checked: show it on the Subdomain field, with every other answer
  // kept. From Review, open Subdomain directly: goForward would re-run the schema and clear the error.
  const showSubdomainTaken = async (current: ScreenId) => {
    const isOnSubdomain = current === SCREEN_IDS.subdomain;

    forms
      .getForm(current)
      .setError(
        SETUP_FIELDS.subdomain,
        { message: TAKEN_MESSAGE },
        { shouldFocus: isOnSubdomain },
      );

    if (!isOnSubdomain) {
      await navigate(SCREENS.subdomain.path);
    }
  };

  // The last screen's Next: send it (every answer, or only the subdomain for Set up payments later), then
  // move on and lock what was sent.
  const submitApplication = async (current: ScreenId) => {
    if (isSubmitting || !provider) {
      return;
    }

    const form = forms.getForm(current);
    let request: ApplicationRequest;

    if (isPaymentProvider(provider)) {
      // Review can be reopened with the browser's Back button after an earlier screen was broken, so
      // check every screen again before sending.
      const order = getScreenOrder(provider);

      if (
        await openFirstFailing(
          current,
          order.slice(0, order.indexOf(SCREEN_IDS.review)),
        )
      ) {
        return;
      }

      request = {
        // Through the schema, so the answers are typed and sent the way they were checked (trimmed).
        // Every screen passed above, so parse() does not throw.
        answers: setupSchema.parse(form.getValues()),
        origin: ORIGINS.landing,
        provider,
      };
    } else {
      request = {
        origin: ORIGINS.landing,
        provider,
        subdomain: form.getValues(SETUP_FIELDS.subdomain).trim(),
      };
    }

    const result = await submit(request);

    if (result === SUBMIT_RESULTS.sent) {
      await goForward(current, { submitted: true });
    } else if (result === SUBMIT_RESULTS.subdomainTaken) {
      await showSubdomainTaken(current);
    }
  };

  const goNext = async () => {
    if (
      !screen ||
      isChecking ||
      !(await checkScreen(forms.getForm(screen), screen, {
        focus: true,
      }))
    ) {
      return;
    }

    const isSubmitScreen = !!provider && screen === getSubmitScreen(provider);

    // The name is checked before the long screens. A screen that sends it doesn't check first: the request
    // says if the name is taken.
    if (
      screen === SCREEN_IDS.subdomain &&
      !isSubmitScreen &&
      !(await check(forms.getForm(screen)))
    ) {
      return;
    }

    if (isSubmitScreen) {
      await submitApplication(screen);
    } else if (returnsToReview) {
      await goBackToReview(screen);
    } else {
      await goForward(screen);
    }
  };

  const goBack = () => {
    if (!previous) {
      return;
    }

    void navigate(SCREENS[previous].path);
  };

  return {
    goBack,
    goNext,
    isReachable,
    isSubmitting: isChecking || isSubmitting,
    returnsToReview,
    submitError: checkError ?? submitError,
  };
};
