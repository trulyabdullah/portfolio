import type { Credentials, PairState, Selection } from '../../shared/pair.ts';

export const get = <T extends HTMLElement = HTMLElement>(selector:string) => document.querySelector<T>(selector)!;
export const button = (selector:string) => get<HTMLButtonElement>(selector);
export const endButton = button('[data-disconnect]');
export const items = [...document.querySelectorAll<HTMLElement>('[data-project]')];
export const detailsButton = button('[data-details]');
export const controls = [...document.querySelectorAll<HTMLButtonElement>('[data-move],[data-details],button[data-project]')];

export class PairError extends Error {
  status:number;
  constructor(status:number,message:string) { super(message); this.status=status; }
}
export const ended = (e:unknown) => e instanceof PairError && (e.status === 410 || e.status === 403);
export const message = (e:unknown) => e instanceof PairError ? e.message : 'Connection lost. Please try again.';

export async function api<T>(action:'create'|'claim'|'state'|'select'|'approve'|'close', credentials?:Credentials, input?:object):Promise<T> {
  const headers = new Headers();
  if (action !== 'state' && !input) input = {};
  if (credentials) {
    headers.set('X-Pair-ID',credentials.id);
    headers.set('Authorization','Bearer '+credentials.key);
  }
  if (input) headers.set('Content-Type','application/json');
  const response = await fetch('/api/pair/'+action, {
    method:action==='state'?'GET':'POST', headers, body:input ? JSON.stringify(input) : undefined,
    signal:AbortSignal.timeout(action==='create' ? 12000 : 4500), redirect:'error', cache:'no-store',
  });
  if (!response.headers.get('Content-Type')?.includes('application/json')) throw new Error();
  const result = await response.json();
  if (!response.ok) throw new PairError(response.status,result.error?.message || 'Pairing unavailable.');
  return result.data;
}

// The phone and host share order, labels and the meaning of each control.
export function deck(onChange:(selection:Selection)=>void) {
  let current:Selection = { selected:items[0]!.dataset.project!, details:false, seq:0 };
  function render(next:Selection) {
    if (!items.some(item=>item.dataset.project === next.selected)) return false;
    current = { selected:next.selected, details:next.details, seq:next.seq };
    for (const item of items) {
      const chosen = item.dataset.project === current.selected;
      if (item instanceof HTMLButtonElement) item.setAttribute('aria-pressed',String(chosen));
      else {
        item.hidden = !chosen;
        item.querySelector<HTMLElement>('.deck-detail')!.hidden = !chosen || !current.details;
      }
    }
    detailsButton.setAttribute('aria-expanded',String(current.details));
    detailsButton.textContent = current.details ? 'Hide details' : 'Show details';
    return true;
  }
  for (const control of controls) control.onclick = () => {
    if (control === detailsButton) return onChange({...current,details:!current.details});
    const index = items.findIndex(item=>item.dataset.project === current.selected);
    const target = control.dataset.project ?? items[(index + Number(control.dataset.move) + items.length)%items.length]!.dataset.project!;
    onChange({...current,selected:target,details:false});
  };
  get('.deck-actions').hidden = false;
  return {render, current:()=>current};
}

export function watch(credentials:Credentials,session:{expires:number;serverTime:number},role:'host'|'phone',onState:(data:PairState)=>void,
                      onDelay:(seconds:number)=>void,onEnd:(message:string)=>void) {
  const timer = get('.expiry');
  // Compare durations so differently set device clocks do not prolong the countdown.
  const deadline = Date.now() + (session.expires*1000 - session.serverTime);
  let reading = true, busy = false, stopped = false, failures = 0;
  const interval = role === 'host' ? 1000 : 2000;
  let timeout:number|undefined;
  function pause() {
    reading = false;
    clearTimeout(timeout);
  }
  function stop() {
    stopped = true;
    pause();
    clearInterval(clock);
    document.removeEventListener('visibilitychange',visibility);
    timer.hidden = true;
    removeEventListener('pagehide',leave);
  }
  function leave() {
    stop();
    onEnd('Session left. Start a new pairing on the deck.');
  }
  function tick() {
    const seconds = Math.ceil((deadline-Date.now())/1000);
    if (seconds <= 0) {
      stop();
      onEnd('Session expired. Start a new pairing on the deck.');
      return;
    }
    timer.hidden = false;
    timer.textContent = Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+' left';
  }
  async function poll() {
    if (!reading || busy || document.hidden) return;
    if (Date.now() >= deadline) return tick();
    busy = true;
    let delay = interval;
    try {
      const data = await api<PairState>('state',credentials);
      if (!reading) return;
      failures = 0;
      onState(data);
      if (role === 'phone' && data.state === 'active') pause();
    } catch (error) {
      if (!reading) return;
      if (ended(error) || error instanceof PairError && error.status===429) {
        stop();
        onEnd(message(error));
        return;
      }
      delay = Math.min(8000,2000*2**failures++);
      onDelay(delay/1000);
    } finally {
      busy = false;
      if (reading && !document.hidden) timeout = window.setTimeout(poll,delay);
    }
  }
  function visibility() {
    clearTimeout(timeout);
    tick();
    if (!document.hidden && !stopped) void poll();
  }
  const clock = window.setInterval(tick,1000);
  document.addEventListener('visibilitychange',visibility);
  addEventListener('pagehide',leave);
  tick();
  if (!stopped && !document.hidden) timeout = window.setTimeout(poll,interval);
  return {stop,pause};
}

export async function disconnect(credentials:Credentials) {
  endButton.disabled = true;
  try { await api('close',credentials); }
  catch (error) { if (!ended(error)) return 'Stopped locally. The session will expire automatically.'; }
  finally { endButton.disabled = false; }
  return 'Disconnected.';
}
