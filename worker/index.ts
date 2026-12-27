import { isDaylight } from '../shared/scene.ts';

type Env = { DB: D1Database; ASSETS: Fetcher; APP_ENV: string };

function json(value: unknown, status = 200) {
  return Response.json(status < 400 ? { data: value } : { error: { message: value } }, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}

// Loopback-only transport spike. A public deployment must use the approved pairing flow.
async function previewPair(request: Request, db: D1Database, action: string) {
  const url = new URL(request.url);
  const read = action === 'state';
  if (request.method !== (read ? 'GET' : 'POST')) return json('Method not allowed', 405);
  if (!read && request.headers.get('Origin') !== url.origin) return json('Invalid origin', 403);
  const now = Math.floor(Date.now() / 1000);
  if (action === 'create') {
    const id = crypto.randomUUID();
    const host = crypto.randomUUID();
    const remote = crypto.randomUUID();
    const expires = now + 120;
    await db.batch([
      db.prepare('DELETE FROM pairs WHERE expires_at <= ?').bind(now),
      db.prepare(`INSERT INTO pairs (id,host_hash,phone_hash,state,selected,expires_at)
        VALUES (?, ?, ?, 'active','day', ?)`).bind(id, await digest(host), await digest(remote), expires),
    ]);
    return json({ id, host, remote, expires }, 201);
  }
  const id = request.headers.get('X-Pair-ID');
  const key = request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9-]{36})$/)?.[1];
  if (!key || !id || id.length !== 36) return json('Invalid session', 403);
  const hash = await digest(key);
  if (read) {
    const state = await db.prepare(`SELECT selected,seq FROM pairs
      WHERE id=? AND host_hash=? AND state='active' AND expires_at>?`)
      .bind(id, hash, now).first();
    return state ? json(state) : json('Session unavailable', 410);
  }
  if (action === 'close') {
    await db.prepare('DELETE FROM pairs WHERE id=? AND host_hash=?').bind(id, hash).run();
    return json({ closed: true });
  }
  const selected = request.headers.get('X-Scene');
  if (!isDaylight(selected)) return json('Invalid scene', 400);
  const result = await db.prepare(`UPDATE pairs SET selected=?, seq=seq+1
    WHERE id=? AND phone_hash=? AND state='active' AND expires_at>?`)
    .bind(selected, id, hash, now).run();
  return result.meta.changes ? json({ selected }) : json('Session unavailable', 410);
}

async function digest(token: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}

export default {
  async fetch(request, env) {
    const { pathname, hostname } = new URL(request.url);
    if (pathname !== '/api' && !pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (pathname === '/api/health') {
      return request.method === 'GET' ? json({ status: 'ok' }) : json('Method not allowed', 405);
    }
    const action = pathname.match(/^\/api\/pair\/(create|state|select|close)$/)?.[1];
    if (!action || env.APP_ENV !== 'local' || !['localhost', '127.0.0.1', '[::1]'].includes(hostname)) {
      return json('Not found', 404);
    }
    try {
      return await previewPair(request, env.DB, action);
    } catch {
      return json('Local pairing is unavailable', 503);
    }
  },
} satisfies ExportedHandler<Env>;
