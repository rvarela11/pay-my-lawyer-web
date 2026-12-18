import type { FieldValues, UseFormReturn } from 'react-hook-form';
import type { ScreenId } from '@/pages/CreateAccountSetup/ids.ts';
import { SCREENS } from '@/pages/CreateAccountSetup/steps.ts';

// Whether a screen's answers pass. A screen with no fields always does. `focus` moves focus to the
// first invalid field, for the screen the lawyer is on.
export const checkScreen = async (
  form: UseFormReturn<FieldValues>,
  screen: ScreenId,
  { focus }: { focus: boolean },
): Promise<boolean> => {
  const { fields } = SCREENS[screen];

  if (fields.length === 0) {
    return true;
  }

  const isValid = await form.trigger([...fields], { shouldFocus: focus });

  if (!isValid) {
    markTouched(form, fields);
  }

  return isValid;
};

// The first of these screens whose answers fail, or null. It opens nothing.
export const findFirstFailingScreen = async (
  form: UseFormReturn<FieldValues>,
  screens: readonly ScreenId[],
): Promise<ScreenId | null> => {
  for (const screen of screens) {
    if (!(await checkScreen(form, screen, { focus: false }))) {
      return screen;
    }
  }

  return null;
};

// Next checks fields without submitting, so mark them touched: onTouched then re-checks each change
// and clears an error as soon as it's fixed.
export const markTouched = (
  form: UseFormReturn<FieldValues>,
  fields: readonly string[],
) => {
  for (const field of fields) {
    form.setValue(field, form.getValues(field), { shouldTouch: true });
  }
};

// An error shown on a screen can be out of date by the time it opens again (raising or lowering your %
// in About you changes the owners' total), so check those fields again before opening it. A stale error
// that rendered for a moment would take focus from the heading and then vanish.
export const refreshErrors = async (
  form: UseFormReturn<FieldValues>,
  screen: ScreenId,
): Promise<void> => {
  const stale = SCREENS[screen].fields.filter(
    (field) => form.getFieldState(field).error,
  );

  if (stale.length > 0) {
    await form.trigger(stale);
  }
};
