import { challengeAction, loopback } from '../shared/pair.ts';

export type Env = {
  DB:D1Database;
  ASSETS:Fetcher;
  APP_ENV:string;
  SITE_ORIGIN:string;
  TURNSTILE_SITEKEY:string;
  TURNSTILE_SECRET:string;
  RATE_SALT:string;
  PAIR_ENABLED:string;
  COMMUNITY_ENABLED:string;
  PIXELS_ENABLED:string;
  MAP_ENABLED:string;
  WRITES_ENABLED:string;
  WRITE_LIMIT:RateLimit;
  PAIR_LIMIT:RateLimit;
};

export class ApiError extends Error {
  status:number;
  code:string;
  constructor(status:number,code:string,message:string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export const forbidden = () => new ApiError(403,'forbidden','Request denied.');
export const unavailable = () => new ApiError(503,'unavailable','This feature is unavailable. Try again later.');
export const invalid = () => new ApiError(400,'invalid','Invalid request.');
const oversized = () => new ApiError(413,'too_large','Request too large.');
export function json(value:unknown,status=200) {
  const headers = new Headers({
    'Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff',
    'Referrer-Policy':'no-referrer',
    'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy':"default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  });
  if (status === 429) headers.set('Retry-After','60');
  return Response.json(status < 400 ? {data:value} : {error:value},{status,headers});
}

export async function body(request:Request, fields:string[]):Promise<Record<string,unknown>> {
  if (Number(request.headers.get('Content-Length')) > 8192) throw oversized();
  if (!fields.length && (!request.body || request.headers.get('Content-Length') === '0')) return {};
  if (request.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') throw invalid();
  const stream = request.body?.getReader();
  if (!stream) throw invalid();
  const decoder = new TextDecoder();
  let size = 0, raw = '';
  while (true) {
    const {value,done} = await stream.read();
    if (done) break;
    size += value.byteLength;
    if (size > 8192) { await stream.cancel(); throw oversized(); }
    raw += decoder.decode(value,{stream:true});
  }
  let data:unknown;
  try { data = JSON.parse(raw+decoder.decode()); } catch { throw invalid(); }
  if (!data || typeof data !== 'object' || Array.isArray(data) ||
      Object.keys(data).some(field=>!fields.includes(field))) throw invalid();
  return data as Record<string,unknown>;
}

export function checkOrigin(request:Request, env:Env, pairing = false) {
  const url = new URL(request.url);
  if (env.SITE_ORIGIN !== url.origin || (request.method === 'POST' && request.headers.get('Origin') !== env.SITE_ORIGIN))
    throw forbidden();
  if ((url.search && (pairing || request.method === 'POST')) || url.hash) throw invalid();
  const local = env.APP_ENV === 'local';
  const dummy = /^[123]x0{16,}/;
  if (local ? !loopback(url.hostname) :
    (!['production','staging'].includes(env.APP_ENV) || url.protocol !== 'https:' || loopback(url.hostname) ||
      dummy.test(env.TURNSTILE_SITEKEY) || dummy.test(env.TURNSTILE_SECRET))) throw forbidden();
  if (!env.DB || !env.ASSETS) throw unavailable();
  if (!pairing && request.method === 'GET') return;
  if (env.WRITES_ENABLED !== 'true' || (pairing && (env.PAIR_ENABLED !== 'true' || !env.PAIR_LIMIT)) ||
      !env.TURNSTILE_SITEKEY || !env.TURNSTILE_SECRET || !env.WRITE_LIMIT ||
      !env.RATE_SALT || env.RATE_SALT.length < 32) throw unavailable();
}

const encoder = new TextEncoder();
export const hex = (bytes:Uint8Array) => Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
export async function digest(text:string) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(text))));
}
export async function limit(binding:RateLimit,key:string) {
  if (!(await binding.limit({key})).success) throw new ApiError(429,'rate_limited','Too many requests. Wait a minute before trying again.');
}
export async function addressLimit(request:Request,env:Env,route:string) {
  const address = env.APP_ENV === 'local' ? 'loopback' : request.headers.get('CF-Connecting-IP');
  if (!address) throw forbidden();
  const message = [new Date().toISOString().slice(0,10),address,route].join('|');
  await limit(env.WRITE_LIMIT,await keyedDigest(env,message));
}
export async function keyedDigest(env:Env,message:string) {
  const salt = await crypto.subtle.importKey('raw',encoder.encode(env.RATE_SALT),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const key = await crypto.subtle.sign('HMAC',salt,encoder.encode(message));
  return hex(new Uint8Array(key));
}

export async function verifyChallenge(token:unknown,env:Env,send:typeof fetch,action:string=challengeAction) {
  if (typeof token !== 'string' || !token.trim() || token.length > 2048) throw invalid();
  const result = await send('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
    method:'POST', body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token}),
    signal:AbortSignal.timeout(8000), redirect:'manual',
  });
  if (!result.ok) throw unavailable();
  const check = await result.json<{success:boolean;hostname?:string;action?:string}>();
  const hostname = new URL(env.SITE_ORIGIN).hostname;
  const test = env.APP_ENV === 'local' && loopback(hostname) && /^1x0+AA$/.test(env.TURNSTILE_SECRET)
    && check.hostname === 'example.com' && (!check.action || check.action === action);
  if (check.success !== true || (!test && (check.hostname !== hostname || check.action !== action)))
    throw new ApiError(403,'verification','Verification failed. Try again.');
}
