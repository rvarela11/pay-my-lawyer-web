import { z } from 'zod';
import { apiClient } from '@/api/apiClient.ts';
import { getPortalUrl } from './getPortalUrl.ts';
import { leaveTo } from './leaveTo.ts';

const handoffSchema = z.object({ code: z.string().min(1) });

// Null when it can't be created. The portal then asks for the email and password itself.
const createPortalCode = async () => {
  if (!import.meta.env.VITE_API_URL) {
    return null;
  }

  try {
    const { code } = await apiClient.post({
      path: '/api/auth/portal-handoff',
      schema: handoffSchema,
      withToken: true,
    });

    return code;
  } catch {
    return null;
  }
};

// Opens the firm's portal, already signed in. Only finishes when this version of the site has no portal to open.
export const openPortal = async (subdomain: string) => {
  const portalUrl = getPortalUrl(subdomain);

  if (!portalUrl) {
    return;
  }

  const code = await createPortalCode();

  // After the #, so the browser never sends the code to a server as part of the address.
  await leaveTo(
    code ? `${portalUrl}#handoff=${encodeURIComponent(code)}` : portalUrl,
  );
};
