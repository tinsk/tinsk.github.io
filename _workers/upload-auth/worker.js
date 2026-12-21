// Only issue short-lived ImageKit upload credentials. No media passes through here.
const bytes = new TextEncoder();
const digest = value => crypto.subtle.digest('SHA-256', bytes.encode(value));

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (!origin || origin !== env.EDITOR_ORIGIN) return new Response(null, { status: 403 });
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Authorization',
      'Cache-Control': 'no-store',
      Vary: 'Origin'
    };
    const empty = status => new Response(null, { status, headers });
    if (request.method === 'OPTIONS') return empty(204);
    if (request.method !== 'POST') return empty(405);
    if (!env.IMAGEKIT_PRIVATE_KEY || !env.IMAGEKIT_PUBLIC_KEY || !(env.UPLOAD_SECRET?.length >= 32)) {
      return empty(503);
    }
    const auth = request.headers.get('Authorization') || '';
    if (!crypto.subtle.timingSafeEqual(await digest(auth), await digest('Bearer ' + env.UPLOAD_SECRET))) {
      return empty(401);
    }

    // ImageKit Upload v1 requires HMAC-SHA1 over the token and Unix expiry.
    const token = crypto.randomUUID();
    const expire = Math.floor(Date.now() / 1000) + 180;
    const key = await crypto.subtle.importKey('raw', bytes.encode(env.IMAGEKIT_PRIVATE_KEY),
      { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
    const mac = await crypto.subtle.sign('HMAC', key, bytes.encode(token + expire));
    const signature = Array.from(new Uint8Array(mac), b => b.toString(16).padStart(2, '0')).join('');
    return Response.json({ token, expire, signature, publicKey: env.IMAGEKIT_PUBLIC_KEY }, { headers });
  }
};
