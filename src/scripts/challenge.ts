import { challengeAction } from '../../shared/pair.ts';

type Turnstile = {
  render(container:HTMLElement, options:{
    sitekey:string; action:string; size:'flexible'|'compact'; callback:(token:string)=>void;
    'error-callback':()=>void; 'expired-callback':()=>void; 'timeout-callback':()=>void;
  }):string;
  remove(id:string):void;
};
declare global { interface Window { turnstile?:Turnstile } }

const widgets = new WeakMap<HTMLElement,string>();
let loading:Promise<void>|undefined;
export function resetChallenge(container:HTMLElement) {
  const widget = widgets.get(container);
  if (widget !== undefined) window.turnstile?.remove(widget);
  widgets.delete(container);
}
export async function challenge(container:HTMLElement,sitekey:string,action:string=challengeAction) {
  resetChallenge(container);
  if (!window.turnstile) {
    loading ??= new Promise<void>((resolve,reject)=>{
      const script = document.createElement('script');
      const timeout = setTimeout(failed,12000);
      function failed() {
        clearTimeout(timeout);
        loading = undefined;
        script.remove();
        reject(new Error('Challenge unavailable'));
      }
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.onload = () => { clearTimeout(timeout); resolve(); };
      script.onerror = failed;
      document.head.append(script);
    });
    await loading;
  }
  return new Promise<string>((resolve,reject)=>{
    const failed = () => reject(new Error('Challenge failed'));
    const widget = window.turnstile!.render(container,{
      sitekey, action, size:container.clientWidth < 300 ? 'compact' : 'flexible', callback:resolve,
      'expired-callback':failed, 'timeout-callback':failed, 'error-callback':failed,
    });
    widgets.set(container,widget);
  });
}
