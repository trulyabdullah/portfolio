// This entrypoint is only bundled by Playwright. Production uses worker/index.ts.
// Replace just the external Siteverify call so local integration tests need no network.
import { route } from '../worker/index.ts';

async function siteverify(url, init) {
  if (url !== 'https://challenges.cloudflare.com/turnstile/v0/siteverify' ||
      init.method !== 'POST' || !init.body.get('secret')) throw Error('Unexpected verification request');
  const token = init.body.get('response');
  return Response.json({
    success: token === 'XXXX.DUMMY.TOKEN.XXXX' || token === 'wrong-host' || token === 'wrong-action',
    hostname: token === 'wrong-host' ? 'wrong.example' : 'example.com',
    action: token === 'wrong-action' ? 'other' : undefined,
  });
}
export default {
  fetch(request,env) {
    const origin = new URL(request.url).origin;
    if (new URL(request.url).pathname==='/api/map') {
      request=new Request(request,{cf:{country:'IN',colo:'TEST'}});
    }
    return route(request,{...env,SITE_ORIGIN:origin},siteverify);
  },
};
