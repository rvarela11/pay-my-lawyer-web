import { useNavigate } from 'react-router';
import type { Provider, ScreenId } from '@/pages/CreateAccountSetup/ids.ts';
import { getScreenOrder, SCREENS } from '@/pages/CreateAccountSetup/steps.ts';
import type { useSetupForms } from '../useSetupForms.ts';
import type { useSetupProgress } from '../useSetupProgress.ts';
import { refreshErrors } from './screenChecks.ts';
import { getNextScreen, getScreenState } from './screenOrder.ts';

type Options = {
  forms: ReturnType<typeof useSetupForms>;
  progress: ReturnType<typeof useSetupProgress>;
  screen: ScreenId | null;
};

// Moving through the wizard: which screens are reachable, and opening them. Each function opens one screen;
// what Next decides to open is in useWizardNext.
export const useWizardNavigation = ({ forms, progress, screen }: Options) => {
  const navigate = useNavigate();
  const { furthest, markSubmitted, provider, saveProgress, submitted } =
    progress;

  const { isReachable, previous, returnsToReview } = getScreenState({
    furthest,
    provider,
    screen,
    submitted,
  });

  // Saves the chosen provider and opens its first screen. Picking another provider restarts progress there;
  // picking the same one keeps it.
  const goToFirstScreen = async (chosen: Provider) => {
    const first = getScreenOrder(chosen)[0];

    await refreshErrors(forms.getForm(first), first);
    saveProgress({
      furthest: chosen === provider ? furthest : first,
      provider: chosen,
    });
    await navigate(SCREENS[first].path);
  };

  // Opens the next screen and records it as the furthest reached. submitted: the application was just
  // sent, so the lock starts as the next screen opens (any earlier and the screen that sent would close
  // while it's still showing).
  const goToNextScreen = async (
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

  const goToPreviousScreen = () => {
    if (!previous) {
      return;
    }

    void navigate(SCREENS[previous].path);
  };

  // Opens a screen already reached: Review, or one that an edit broke.
  const goToScreen = async (id: ScreenId) => {
    await navigate(SCREENS[id].path);
  };

  return {
    goToFirstScreen,
    goToNextScreen,
    goToPreviousScreen,
    goToScreen,
    isReachable,
    returnsToReview,
  };
};
