import { ApiError, checkOrigin, json, unavailable, type Env } from './guards.ts';
import { cleanupPairs, pair } from './pair.ts';
import { cleanupCommunity, community } from './community.ts';

export async function route(request:Request,env:Env,send:typeof fetch) {
  const path = new URL(request.url).pathname;
  if (path !== '/api' && !path.startsWith('/api/')) return env.ASSETS.fetch(request);
  try {
    const feature = path.match(/^\/api\/(submissions|guestbook|ama|map|pixels|reactions)$/)?.[1];
    if (feature) return await community(request,env,feature,send);
    const action = path.match(/^\/api\/pair\/(create|claim|approve|state|select|close)$/)?.[1];
    const health = path === '/api/health';
    if (!health && !action) throw new ApiError(404,'not_found','Not found.');
    if (request.method !== (health || action === 'state' ? 'GET' : 'POST'))
      throw new ApiError(405,'method','Method not allowed.');
    if (health) return json({status:'ok'});
    checkOrigin(request,env,true);
    return await pair(request,env,action!,send);
  } catch (error) {
    const {message,status,code} = error instanceof ApiError ? error : unavailable();
    return json({message,code},status);
  }
}

export default {
  fetch(request,env) { return route(request,env,fetch); },
  async scheduled(_event,env) { await Promise.all([cleanupPairs(env.DB),cleanupCommunity(env.DB)]); },
} satisfies ExportedHandler<Env>;
