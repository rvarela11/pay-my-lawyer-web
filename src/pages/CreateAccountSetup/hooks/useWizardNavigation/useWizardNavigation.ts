import { useNavigate } from 'react-router';
import { buildApplicationRequest } from '@/pages/CreateAccountSetup/data/submitApplication.ts';
import { FIELDS } from '@/pages/CreateAccountSetup/fields.ts';
import { SCREEN_IDS, type ScreenId } from '@/pages/CreateAccountSetup/ids.ts';
import {
  getScreenOrder,
  isProvider,
  SCREENS,
} from '@/pages/CreateAccountSetup/steps.ts';
import { setSubdomainTaken, useCheckSubdomain } from '../useCheckSubdomain.ts';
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

  // Next checks the screen's answers, then does one of these.
  const goNext = async () => {
    if (
      !screen ||
      isChecking ||
      !(await checkScreen(forms.getForm(screen), screen, { focus: true }))
    ) {
      return;
    }

    if (screen === SCREEN_IDS.provider) {
      await chooseProvider();
      return;
    }

    // Review, or Subdomain on Set up payments later, where the request itself says if the name is taken.
    if (provider && screen === getSubmitScreen(provider)) {
      await sendApplication(screen);
      return;
    }

    // Usio's Subdomain: the name is checked before the long screens.
    if (
      screen === SCREEN_IDS.subdomain &&
      !(await check(forms.getForm(screen)))
    ) {
      return;
    }

    if (returnsToReview) {
      await goBackToReview(screen);
      return;
    }

    await goForward(screen);
  };

  const goBack = () => {
    if (!previous) {
      return;
    }

    void navigate(SCREENS[previous].path);
  };

  // The provider choice's Next: opens the path's first screen. Picking another provider restarts progress
  // there; picking the same one keeps it.
  const chooseProvider = async () => {
    const chosen = forms.providerForm.getValues(FIELDS.provider);

    if (!isProvider(chosen)) {
      return;
    }

    const first = getScreenOrder(chosen)[0];

    await refreshErrors(forms.getForm(first), first);
    saveProgress({
      furthest: chosen === provider ? furthest : first,
      provider: chosen,
    });
    await navigate(SCREENS[first].path);
  };

  // Sends what the path collected (every answer, or only the subdomain for Set up payments later), then
  // moves on and locks it.
  const sendApplication = async (current: ScreenId) => {
    if (isSubmitting || !provider) {
      return;
    }

    // Review can be reopened with the browser's Back button after an earlier screen was broken, so check
    // every screen before this one again.
    const order = getScreenOrder(provider);

    if (
      await openFirstFailing(current, order.slice(0, order.indexOf(current)))
    ) {
      return;
    }

    const result = await submit(
      buildApplicationRequest(provider, forms.getForm(current).getValues()),
    );

    if (result === SUBMIT_RESULTS.sent) {
      await goForward(current, { submitted: true });
    } else if (result === SUBMIT_RESULTS.subdomainTaken) {
      await showSubdomainTaken(current);
    }
  };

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

  // Opens the next screen and records it as the furthest reached. submitted: the application was just
  // sent, so the lock starts as the next screen opens (any earlier and Review would close while it's
  // still showing).
  const goForward = async (
    current: ScreenId,
    { submitted: justSubmitted = false } = {},
  ) => {
    if (!provider) {
      return;
    }

    const next = getNextScreen(provider, current);

    if (!next) {
      return;
    }

    const order = getScreenOrder(provider);

    await refreshErrors(forms.getForm(next), next);

    if (justSubmitted) {
      markSubmitted();
    }

    saveProgress({
      furthest: order.indexOf(next) > order.indexOf(furthest) ? next : furthest,
      provider,
    });
    await navigate(SCREENS[next].path);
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

  // Another firm took the name since it was checked: show it on the Subdomain field, with every other answer
  // kept. From Review, open Subdomain directly: goForward would re-run the schema and clear the error.
  const showSubdomainTaken = async (current: ScreenId) => {
    const isOnSubdomain = current === SCREEN_IDS.subdomain;

    setSubdomainTaken(forms.getForm(current), { focus: isOnSubdomain });

    if (!isOnSubdomain) {
      await navigate(SCREENS.subdomain.path);
    }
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
