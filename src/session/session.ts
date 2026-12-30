import { z } from 'zod';

export const sessionSchema = z.object({
  expiresAt: z.iso.datetime(),
  // The name in the firm's portal address, or null until setup is finished.
  subdomain: z.string().min(1).nullable(),
  token: z.string().min(1),
});

export type Session = z.infer<typeof sessionSchema>;

const STORAGE_KEY = 'pml-session';

const listeners = new Set<() => void>();

const notify = () => listeners.forEach((listener) => listener());

const readStorage = (): unknown => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
  } catch {
    return null;
  }
};

export const clearSession = () => {
  localStorage.removeItem(STORAGE_KEY);
  notify();
};

// Null when signed out, expired, or when what's stored isn't a session.
export const getSession = () => {
  const { data } = sessionSchema.safeParse(readStorage());

  return data && Date.parse(data.expiresAt) > Date.now() ? data : null;
};

// Someone still in setup has no portal yet.
export const hasPortal = () => Boolean(getSession()?.subdomain);

// Only decides what the website shows. The API checks the token itself.
export const isSignedIn = () => getSession() !== null;

export const saveSession = (session: Session) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  notify();
};

export const subscribeToSession = (listener: () => void) => {
  listeners.add(listener);
  // Fires when another tab signs in or out, never for this tab's own changes.
  window.addEventListener('storage', listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};
