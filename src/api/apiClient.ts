import axios, { isAxiosError } from 'axios';
import type { z } from 'zod';
import { clearSession, getSession } from '@/session/session.ts';

type BodyOptions<Answer> = Options<Answer> & { body?: object };

type Options<Answer> = {
  // What goes after the ? in the address, like { page: 2 }.
  params?: Record<string, boolean | number | string>;
  path: string;
  schema: z.ZodType<Answer>;
  // Only for endpoints that need a sign-in. Elsewhere a 401 can mean something else, like a wrong password.
  withToken?: boolean;
};

type RequestOptions<Answer> = BodyOptions<Answer> & {
  method: 'GET' | 'POST';
};

// Each one returns the API's answer, or throws.
export const apiClient = {
  get: <Answer>(options: Options<Answer>) =>
    request({ ...options, method: 'GET' }),
  post: <Answer>(options: BodyOptions<Answer>) =>
    request({ ...options, method: 'POST' }),
};

// A refused token signs the user out, but the page decides where to go next, so it can keep answers
// that weren't sent.
const request = async <Answer>({
  body,
  method,
  params,
  path,
  schema,
  withToken = false,
}: RequestOptions<Answer>): Promise<Answer> => {
  const session = withToken ? getSession() : null;

  try {
    // Without <unknown>, axios types the answer as any. The schema gives it its real type.
    const { data } = await axios.request<unknown>({
      baseURL: import.meta.env.VITE_API_URL,
      data: body,
      headers: session ? { Authorization: `Bearer ${session.token}` } : {},
      method,
      params,
      url: path,
    });

    return schema.parse(data);
  } catch (error) {
    if (withToken && isAxiosError(error) && error.status === 401) {
      clearSession();
    }

    throw error;
  }
};
