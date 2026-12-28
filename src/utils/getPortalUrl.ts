// The firm's portal, or null when this version of the site has no portal to open.
export const getPortalUrl = (subdomain: string) =>
  import.meta.env.VITE_PORTAL_URL?.replace('{subdomain}', subdomain) ?? null;
