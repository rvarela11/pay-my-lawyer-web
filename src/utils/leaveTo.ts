// Opens another site in place of this page, so Back can't return to a filled-in form.
// Never finishes, so a loading button keeps loading until the page is gone.
export const leaveTo = (url: string) => {
  window.location.replace(url);

  return new Promise<never>(() => {});
};
