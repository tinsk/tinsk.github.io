import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, timingSafeEqual } from 'node:crypto';
import worker from './worker.js';

// Workers adds timingSafeEqual to SubtleCrypto. Use Node's equivalent locally.
crypto.subtle.timingSafeEqual = timingSafeEqual;
const env = {
  EDITOR_ORIGIN: 'https://editor.example',
  IMAGEKIT_PUBLIC_KEY: 'public',
  IMAGEKIT_PRIVATE_KEY: 'test-only',
  UPLOAD_SECRET: 'test'.repeat(10)
};
function request(method = 'POST', secret = env.UPLOAD_SECRET, origin = env.EDITOR_ORIGIN, config = env) {
  return worker.fetch(new Request('https://worker.example/', {
    method, headers: { Origin: origin, Authorization: 'Bearer ' + secret }
  }), config);
}

test('disallow other origins, wrong credentials and missing configuration', async () => {
  assert.equal((await request('POST', undefined, 'https://other.example')).status, 403);
  assert.equal((await request('POST', 'wrong')).status, 401);
  assert.equal((await request('GET')).status, 405);
  assert.equal((await request('POST', undefined, undefined, { ...env, UPLOAD_SECRET: '' })).status, 503);
});

test('allow preflight, sign unique short-lived grants without exposing secrets', async () => {
  const preflight = await request('OPTIONS', '');
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), env.EDITOR_ORIGIN);
  const result = await request();
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('cache-control'), 'no-store');
  const grant = await result.json();
  const { token, expire } = grant;
  const now = Math.floor(Date.now() / 1000);
  assert.ok(expire > now && expire <= now + 180);
  assert.notEqual((await (await request()).json()).token, token);
  assert.deepEqual(grant, {
    token, expire, publicKey: env.IMAGEKIT_PUBLIC_KEY,
    signature: createHmac('sha1', env.IMAGEKIT_PRIVATE_KEY).update(token + expire).digest('hex')
  });
});
