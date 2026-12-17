import { useNavigate } from 'react-router';
import {
  isPaymentProvider,
  ORIGINS,
} from '@/pages/CreateAccountSetup/data/submitApplication.ts';
import { FIELDS } from '@/pages/CreateAccountSetup/fields.ts';
import { SCREEN_IDS, type ScreenId } from '@/pages/CreateAccountSetup/ids.ts';
import {
  getScreenOrder,
  isProvider,
  SCREENS,
} from '@/pages/CreateAccountSetup/steps.ts';
import { setupSchema } from '@/pages/CreateAccountSetup/validation.ts';
import { useCheckSubdomain } from '../useCheckSubdomain.ts';
import type { useSetupForms } from '../useSetupForms.ts';
import type { useSetupProgress } from '../useSetupProgress.ts';
import { useSubmitApplication } from '../useSubmitApplication.ts';
import { checkScreen, refreshErrors } from './screenChecks.ts';
import {
  getNextScreen,
  getScreensBeforeReview,
  getScreenState,
} from './screenOrder.ts';

type Options = {
  forms: ReturnType<typeof useSetupForms>;
  progress: ReturnType<typeof useSetupProgress>;
  screen: ScreenId | null;
};

// Moving through the wizard: which screens are reachable, Next (or Back to review, or Submit application on
// Review) and Back.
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

  // Review's Next: send the answers, then move on and lock them.
  const submitApplication = async (current: ScreenId) => {
    if (isSubmitting || !isPaymentProvider(provider)) {
      return;
    }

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

    const sent = await submit({
      // Through the schema, so the answers are typed and sent the way they were checked (trimmed).
      // Every screen passed above, so parse() does not throw.
      answers: setupSchema.parse(forms.getForm(current).getValues()),
      origin: ORIGINS.landing,
      provider,
    });

    if (sent) {
      await goForward(current, { submitted: true });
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

    if (
      screen === SCREEN_IDS.subdomain &&
      !(await check(forms.getForm(screen)))
    ) {
      return;
    }

    if (screen === SCREEN_IDS.review) {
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
