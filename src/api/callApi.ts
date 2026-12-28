import axios, { isAxiosError } from 'axios';
import type { z } from 'zod';
import { clearSession, getSession } from '@/session/session.ts';

type Options<Answer> = {
  body?: object;
  path: string;
  schema: z.ZodType<Answer>;
  // Only for endpoints that need a sign-in. Elsewhere a 401 can mean something else, like a wrong password.
  withToken?: boolean;
};

// Returns the API's answer, or throws. A refused token signs the user out, but the page decides where to
// go next, so it can keep answers that weren't sent.
export const callApi = async <Answer>({
  body,
  path,
  schema,
  withToken = false,
}: Options<Answer>): Promise<Answer> => {
  const session = withToken ? getSession() : null;

  try {
    // Without <unknown>, axios types the answer as any. The schema gives it its real type.
    const { data } = await axios.post<unknown>(path, body, {
      baseURL: import.meta.env.VITE_API_URL,
      headers: session ? { Authorization: `Bearer ${session.token}` } : {},
    });

    return schema.parse(data);
  } catch (error) {
    if (withToken && isAxiosError(error) && error.status === 401) {
      clearSession();
    }

    throw error;
  }
};
