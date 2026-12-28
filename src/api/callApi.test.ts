import axios, { AxiosError } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createSampleError } from '@/mocks/createSampleError.ts';
import { createSampleSession } from '@/mocks/createSampleSession.ts';
import { isSignedIn, saveSession } from '@/session/session.ts';
import { callApi } from './callApi.ts';

const schema = z.object({ code: z.string() });

const call = (withToken?: boolean) =>
  callApi({ body: { a: 1 }, path: '/api/thing', schema, withToken });

describe('callApi', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test');
    saveSession(createSampleSession());
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it.each([
    [true, { Authorization: 'Bearer sample-token' }],
    [false, {}],
  ])('with withToken: %s, sends the headers %j', async (withToken, headers) => {
    const post = vi
      .spyOn(axios, 'post')
      .mockResolvedValue({ data: { code: 'abc' } });

    await expect(call(withToken)).resolves.toEqual({ code: 'abc' });
    expect(post).toHaveBeenCalledExactlyOnceWith(
      '/api/thing',
      { a: 1 },
      { baseURL: 'http://api.test', headers },
    );
  });

  it.each([
    ['signs out after a refused token', true, 401, false],
    ['stays signed in after a 401 on a public request', false, 401, true],
    ['stays signed in after any other error', true, 500, true],
  ])('%s', async (_, withToken, status, signedIn) => {
    const error = createSampleError(status);
    vi.spyOn(axios, 'post').mockRejectedValue(error);

    await expect(call(withToken)).rejects.toBe(error);
    expect(isSignedIn()).toBe(signedIn);
  });

  it("throws when the API can't be reached", async () => {
    vi.spyOn(axios, 'post').mockRejectedValue(new AxiosError('Network Error'));

    await expect(call()).rejects.toThrow('Network Error');
  });

  it.each([{ other: 1 }, '<html>'])(
    'throws for an unexpected answer: %j',
    async (data) => {
      vi.spyOn(axios, 'post').mockResolvedValue({ data });

      await expect(call()).rejects.toThrow(z.ZodError);
    },
  );
});
