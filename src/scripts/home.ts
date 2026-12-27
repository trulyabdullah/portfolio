import { times, isDaylight, type Daylight } from '../../shared/scene.ts';

const art = document.querySelector<HTMLElement>('.coast')!;
const caption = document.querySelector('figcaption')!;
const next = document.querySelector<HTMLButtonElement>('#next-time')!;
const demo = document.querySelector<HTMLButtonElement>('#scene-demo')!;
const button = document.querySelector<HTMLButtonElement>('#pair')!;
const status = document.querySelector<HTMLElement>('#pair-status')!;
const look = { day: 'in daylight', sunset: 'at sunset', night: 'at night' };
let current: Daylight = 'day';

function show(time: Daylight) {
  current = time;
  art.dataset.time = time;
  art.setAttribute('aria-label', `Pixel art of a cat watching the sea ${look[time]}`);
  caption.textContent = 'Seaside ' + look[time];
}
function cycle() {
  show(times[(times.indexOf(current)+1)%times.length]!);
}
next.hidden = demo.hidden = false;
next.addEventListener('click', cycle);
demo.addEventListener('click', () => {
  cycle();
  next.focus({ preventScroll: true });
  art.scrollIntoView({ block: 'center' });
});

type Session = { id: string; host: string; remote: string; expires: number };
let session: Session | undefined;
let timeout: number | undefined;
let sequence = 0;
function headers(s: Session) {
  return { 'Authorization': 'Bearer ' + s.host, 'X-Pair-ID': s.id };
}
function stop(message: string) {
  clearTimeout(timeout);
  if (session) {
    void fetch('/api/pair/close', { method: 'POST', headers: headers(session), keepalive: true })
      .catch(() => undefined);
  }
  session = undefined;
  button.textContent = 'Open controller ↗';
  status.textContent = message;
}

async function poll(s: Session) {
  if (s !== session) return;
  if (s.expires * 1000 <= Date.now()) return stop('Session ended. Open a new controller to reconnect.');
  if (!document.hidden) {
    try {
      const res = await fetch('/api/pair/state', { headers: headers(s), signal: AbortSignal.timeout(4000) });
      if (!res.ok) throw Error();
      const { data }: { data: { seq: number; selected: unknown } } = await res.json();
      if (s !== session) return;
      if (data.seq > sequence && isDaylight(data.selected)) {
        show(data.selected);
        sequence = data.seq;
        status.textContent = 'Seaside ' + look[data.selected] + '.';
      }
    } catch {
      if (s === session) stop('Session unavailable. You can reconnect.');
      return;
    }
  }
  if (s === session) timeout = window.setTimeout(() => poll(s), 1000);
}

button.hidden = false;
button.addEventListener('click', async () => {
  if (session) return stop('Disconnected.');
  const tab = window.open('about:blank', '_blank');
  if (!tab) {
    status.textContent = 'Allow a new tab for this local controller.';
    return;
  }
  tab.opener = null;
  button.disabled = true;
  try {
    const res = await fetch('/api/pair/create', { method: 'POST', signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw Error();
    const { data }: {data: Session} = await res.json();
    tab.location.replace('/remote/#' + data.id + '.' + data.remote);
    session = data;
    sequence = 0;
    status.textContent = 'Controller active for two minutes.';
    button.textContent = 'Disconnect';
    art.scrollIntoView({ block: 'center' });
    void poll(session);
  } catch {
    tab.close();
    status.textContent = 'The controller needs the local API. Run npm start and open localhost:8787.';
  } finally {
    button.disabled = false;
  }
});
addEventListener('pagehide', () => { if (session) stop('Disconnected.'); });
