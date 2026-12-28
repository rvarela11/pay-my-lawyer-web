import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createSampleSession } from '@/mocks/createSampleSession.ts';
import { isSignedIn, saveSession } from '@/session/session.ts';
import { ApiError } from './ApiError.ts';
import { callApi } from './callApi.ts';

const fetchMock = vi.fn<typeof fetch>();
const schema = z.object({ code: z.string() });

const call = (withToken?: boolean) =>
  callApi({ body: { a: 1 }, path: '/api/thing', schema, withToken });

describe('callApi', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test');
    vi.stubGlobal('fetch', fetchMock);
    saveSession(createSampleSession());
  });

  afterEach(() => {
    fetchMock.mockReset();
    sessionStorage.clear();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each([
    [true, 'Bearer sample-token'],
    [false, null],
  ])('with withToken: %s, sends the token: %s', async (withToken, expected) => {
    fetchMock.mockResolvedValue(Response.json({ code: 'abc' }));

    await expect(call(withToken)).resolves.toEqual({ code: 'abc' });

    const [url, options] = fetchMock.mock.calls[0];

    expect(url).toBe('http://api.test/api/thing');
    expect(options).toMatchObject({ body: '{"a":1}', method: 'POST' });
    expect(new Headers(options?.headers).get('Authorization')).toBe(expected);
  });

  it.each([
    ['a refused token', true, 401, false],
    ['a 401 on a public request', false, 401, true],
    ['any other error', true, 500, true],
  ])(
    'throws for %s, and only a refused token signs out',
    async (_, withToken, status, signedIn) => {
      fetchMock.mockResolvedValue(Response.json({}, { status }));

      const error = await call(withToken).catch((reason: unknown) => reason);

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toHaveProperty('status', status);
      expect(isSignedIn()).toBe(signedIn);
    },
  );

  it.each([
    ['no connection', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['the wrong fields', () => Promise.resolve(Response.json({ other: 1 }))],
    ['a page instead of JSON', () => Promise.resolve(new Response('<html>'))],
  ])('throws an ApiError without a status for %s', async (_, answer) => {
    fetchMock.mockImplementation(answer);

    const error = await call().catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toHaveProperty('status', undefined);
  });
});
