# Create Account setup wizard

## How it flows

- `CreateAccountSetup.tsx` is the layout. It renders the step indicator, the current screen (`<Outlet />`) inside one `<form>`, and Back/Next.
- The provider choice (`ProviderScreen`, its own small form in `validation.ts`) picks the path. Usio asks Portal address, Business details, About you, Beneficial owners and Review & submit, then opens Portal (its `STAGES` entry). Every screen up to Review uses the shared form, so another provider would reuse them and only decide its screens after Review. `steps.ts` defines every screen in `SCREENS` (path, title, the fields Next checks) and each provider's order in `STAGES`. Order always comes from `STAGES`, never from numbers. `SUBMIT_SCREENS` names the screen whose Next sends the application on each path. "Later" asks only for the portal address: its button reads "Create portal" (`NEXT_LABEL_OVERRIDES`, read by `getNextLabel`) and sends it, then opens Portal.
- The answers live in one React Hook Form, the setup form (`setupSchema`), created in `hooks/useSetupForms.ts` beside the provider choice's form. Both live in the layout, so answers survive moving between screens.
- Two hooks run Back and Next. `hooks/useWizardNavigation/useWizardNavigation.ts` only opens screens, one outcome per function (`goToFirstScreen`, `goToNextScreen`, `goToPreviousScreen`, `goToScreen`), and says which screens are reachable. `hooks/useWizardNext.ts` decides what Next does on each screen and calls those; navigation never calls it back.
- Next (`handleNext` in `useWizardNext`) validates only the current screen's `fields` with `trigger`, marks them touched, then moves on and records the furthest screen reached. Opening a screen past that redirects to the furthest one. On Usio's Portal address, Next also asks whether the name is free (`hooks/useCheckPortalAddress.ts`), through the JSON fake in `data/checkPortalAddress.ts` until the backend has an endpoint (#142): `taken`, `admin`, `demo`, `pay` and `www` are taken (`TAKEN_PORTAL_ADDRESSES`; Create portal finds them taken too), `error` fails. Back to the provider choice keeps every answer; picking another provider restarts progress at Portal address.
- Once Review has been reached, Next on an earlier screen reads "Back to review" (`returnsToReview`). It checks that screen, then every screen up to Review, and opens the first that now fails (an edit can break a later screen, like raising your % past the owners' total) or Review. The hook's folder, `hooks/useWizardNavigation/`, holds its helpers: `screenOrder.ts` (`getScreenState`: whether a screen is reachable, what Back opens, whether Next returns to Review; plus `getNextScreen` and `getScreensBeforeReview`) and `screenChecks.ts` (`checkScreen`, `findFirstFailingScreen`, which opens nothing, and `refreshErrors`).
- On Review, Next reads "Submit application" and sends the answers, portal address included (sent as `subdomain`, the backend's name for it), through the JSON fake in `data/submitApplication.ts` until the backend is connected (#43, #143). Later's Create portal sends only the portal address, with no check first. To try by hand: the portal address `late` was taken since it was checked (Portal address opens with the error on the field, every answer kept), and the portal address `fail` or `error@example.com` as the About you email returns the error. Once it succeeds, Portal opens, and `progress.submitted` locks the screens marked `lockedAfterSubmit` in `SCREENS` (the provider choice and every screen up to and including Review, so Portal address on both paths): they redirect. Each screen's `nextLabel` is its main button's label (`null` on Portal, which has none), and its `hasBack` says whether it shows Back. Back is hidden once anything is sent, since it would lead into a locked screen.
- Progress is in memory only (`hooks/useSetupProgress.ts`): every visit starts at the provider choice. No resume, by design.
- Routes come from `SCREENS` in `createAccountSetupRoute.tsx`. Screens with the date picker load lazily (`LAZY_SCREENS`). A screen without an element yet shows `PlaceholderScreen`.

## Validation

- The setup form's schema (`setupSchema`) is in `validation.ts`, built from the rules in `rules.ts`; its field names and each screen's field list are in `fields.ts`.
- Beneficial owners: each owner is checked in the owner dialog's own form (`components/owners/OwnerDialog/validation.ts`), which builds its schema with `ownerSchema(remaining)`. `setupSchema`'s `superRefine` (`checkOwnersTotal`) checks on Next that the applicant's % plus the owners' % is at most 100.

## Adding a screen

1. Add its id to `SCREEN_IDS` (`ids.ts`) and its path to `PATHS` (`src/routes/paths.ts`).
2. Add it to `SCREENS` and to each provider's `STAGES` that asks it, in `steps.ts`.
3. Add its fields to `SETUP_FIELDS` and a `<SCREEN>_FIELDS` list in `fields.ts`, and its rules to `setupSchema` in `validation.ts`.
4. Create the screen in `screens/` and register it in `createAccountSetupRoute.tsx` (lazily if it uses the date picker).

## Adding a provider

Add its id to `PROVIDER_IDS`, its option to `PROVIDER_OPTIONS` (`ProviderScreen`), its submit screen (the one whose Next sends the application) in `SUBMIT_SCREENS`, and its `STAGES`: Usio's stages up to Review followed by its own screens after Review. If a third path needs the same stages, pull them into a shared list then (rule of three). It uses the shared form, so there's no form or schema to add.

## Gotchas

- Dialogs render through a portal, but React events still bubble to the wizard's `<form>`. A dialog with its own form calls `event.stopPropagation()` on submit, or it triggers Next.
- The owners screens read owners with `useWatch`: `getValues` is one render stale after `append`/`remove`. The applicant uses `getValues`, since it doesn't change on that screen.
- Don't `autoFocus` inside a MUI Dialog. Under StrictMode the focus trap moves focus to the dialog box. Focus in the transition's `onEntered` instead (`RemoveOwnerDialog`).
- A name check or send still running when the lawyer leaves the screen is ignored when it comes back (`hasLeftScreen` in `useCheckPortalAddress` and `useSubmitApplication`), so it can't move them from wherever they went. The portal address field is read-only while either runs.
- Tests render the wizard in `<StrictMode>` through the real router (`CreateAccountSetup.test.tsx`).
