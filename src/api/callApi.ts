import type { z } from 'zod';
import { clearSession, getSession } from '@/session/session.ts';
import { ApiError } from './ApiError.ts';

type Options<Answer> = {
  body?: object;
  path: string;
  schema: z.ZodType<Answer>;
  // Only for endpoints that need a sign-in. Elsewhere a 401 can mean something else, like a wrong password.
  withToken?: boolean;
};

const getHeaders = (withToken: boolean) => {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  const session = withToken ? getSession() : null;

  if (session) {
    headers.set('Authorization', `Bearer ${session.token}`);
  }

  return headers;
};

// Returns the API's answer, or throws an ApiError. A refused token signs the user out, but the page
// decides where to go next, so it can keep answers that weren't sent.
export const callApi = async <Answer>({
  body,
  path,
  schema,
  withToken = false,
}: Options<Answer>): Promise<Answer> => {
  let response: Response;

  try {
    response = await fetch(`${import.meta.env.VITE_API_URL}${path}`, {
      body: body && JSON.stringify(body),
      headers: getHeaders(withToken),
      method: 'POST',
    });
  } catch (cause) {
    throw new ApiError(`${path} could not be reached`, { cause });
  }

  if (!response.ok) {
    if (withToken && response.status === 401) {
      clearSession();
    }

    throw new ApiError(`${path} answered ${response.status}`, {
      status: response.status,
    });
  }

  try {
    return schema.parse(await response.json());
  } catch (cause) {
    throw new ApiError(`${path} sent an unexpected answer`, { cause });
  }
};
