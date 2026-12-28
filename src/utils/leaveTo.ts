// Opens another site. Finishes once this page is left, so a loading button keeps loading until then.
export const leaveTo = (url: string) =>
  new Promise<void>((resolve) => {
    window.addEventListener('pagehide', () => resolve(), { once: true });
    window.location.assign(url);
  });
