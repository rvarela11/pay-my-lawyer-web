const PORTAL_DOMAIN = 'paymylawyer.cc';

// Where a firm's portal lives, like biglaw.paymylawyer.cc. The field can hold spaces around the name.
export const getPortalAddress = (portalAddress: string) =>
  `${portalAddress.trim()}.${PORTAL_DOMAIN}`;
