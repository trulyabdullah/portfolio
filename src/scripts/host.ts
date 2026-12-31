import { loopback, type Host, type Credentials, type PairState } from '../../shared/pair.ts';
import { api, button, deck, disconnect, endButton, get, message, watch, ended } from './pair-client.ts';
import { challenge, resetChallenge } from './challenge.ts';

const slides = deck(next=>slides.render(next));
const start = button('#pair');
const status = get('#pair-status');
const invite = get('.invite');
const qr = get<HTMLCanvasElement>('.invite canvas');
const copy = button('#copy-invite');
const open = button('#open-remote');
const fallback = get<HTMLInputElement>('.invite input');
const confirm = get('.confirm');
const approve = button('#approve');
const reject = button('#reject');
const sitekey = get('#deck').dataset.sitekey!;
const local = loopback(location.hostname);
let connection:Credentials|undefined;
let monitor:ReturnType<typeof watch>|undefined;
let link = '';
let phase = '';
let lastSequence = 0;
let deciding = false;
let interrupted = false;

function clearInvite() {
  invite.hidden = qr.hidden = fallback.hidden = true;
  qr.width = 0;
  fallback.value = link = '';
}
function finish(note:string) {
  monitor?.stop();
  connection = monitor = undefined;
  phase = '';
  lastSequence = 0;
  interrupted = false;
  clearInvite();
  get('.pair-code').textContent = '';
  confirm.hidden = endButton.hidden = true;
  start.hidden = start.disabled = false;
  get('#deck-intro').hidden = false;
  start.textContent = 'Pair again';
  status.textContent = note;
}
function show(data:PairState) {
  if (deciding || !connection) return;
  if (phase === data.state && !interrupted && data.seq <= lastSequence) return;
  interrupted = false;
  if (data.state === 'open') {
    if (phase === 'open') status.textContent = 'Waiting for a controller…';
    return;
  }
  if (data.state === 'waiting' && phase !== 'active') {
    clearInvite();
    phase = 'waiting';
    confirm.hidden = false;
    get('.pair-code').textContent = data.code!;
    status.textContent = 'Approve only if the codes match.';
  }
  if (data.state === 'active') {
    phase = 'active';
    confirm.hidden = true;
    get('.pair-code').textContent = '';
    status.textContent = 'Controller connected.';
    if (data.seq > lastSequence) {
      if (!slides.render(data)) return finish('The deck changed. Reload this page to pair again.');
      lastSequence = data.seq;
    }
  }
}

async function offer(data:Host) {
  const session = connection = { id:data.id, key:data.host };
  phase = 'open';
  link = location.origin+'/remote/#'+data.id+'.'+data.invite;
  open.hidden = !local;
  copy.textContent = 'Copy pairing link';
  get('#scan').textContent = local ? 'Local preview. Open a second tab on this computer. A phone needs the HTTPS site.' :
    'Scan with your phone camera. Keep this link private.';
  invite.hidden = endButton.hidden = false;
  start.hidden = true;
  get('#deck-intro').hidden = true;
  status.textContent = 'Waiting for a controller…';
  monitor = watch(session,data,'host',show,seconds=>{
    interrupted = true;
    status.textContent = 'Connection interrupted. Retrying in '+seconds+' s.';
  },finish);
  try {
    const {toCanvas} = await import('qrcode');
    if (connection !== session || !link) return;
    await toCanvas(qr,link,{width:400,margin:4,errorCorrectionLevel:'M'});
    qr.style.removeProperty('width');
    qr.style.removeProperty('height');
    if (connection === session && link) qr.hidden = false;
  } catch {
    if (connection === session && link) get('#scan').textContent = 'QR unavailable. Use the private link instead.';
  }
}

start.hidden = false;
start.onclick = async () => {
  if (!sitekey) {
    status.textContent = 'Pairing is off on this site. The deck still works here.';
    return;
  }
  start.disabled = true;
  status.textContent = 'Verifying with Cloudflare…';
  let verified = false;
  try {
    const token = await challenge(get('#challenge'),sitekey);
    verified = true;
    resetChallenge(get('#challenge'));
    status.textContent = 'Creating your invitation…';
    const {selected,details} = slides.current();
    const data = await api<Host>('create',undefined,{selected,details,token});
    await offer(data);
  } catch (error) {
    resetChallenge(get('#challenge'));
    start.disabled = false;
    status.textContent = verified ? message(error)+(local?' Start the local Worker with npm start.':'') :
      'Verification unavailable. Check your connection and try again. The deck still works here.';
  }
};
open.onclick = () => {
  if (link) window.open(link,'_blank','noopener,noreferrer');
};
copy.onclick = async () => {
  const value = link;
  if (!value) return;
  try {
    await navigator.clipboard.writeText(value);
    if (link === value) copy.textContent = 'Copied!';
  } catch {
    if (link !== value) return;
    fallback.value = value;
    fallback.hidden = false;
    fallback.select();
    copy.textContent = 'Select and copy the link below';
  }
};
async function decide(accept:boolean) {
  if (deciding || !connection) return;
  const session = connection;
  deciding = approve.disabled = reject.disabled = endButton.disabled = true;
  try {
    const response = await api<PairState>('approve',session,{approve:accept});
    if (session !== connection) return;
    deciding = false;
    if (accept) show(response);
    else finish('Connection rejected.');
  } catch (error) {
    if (session === connection) {
      if (ended(error)) finish(message(error));
      else status.textContent = 'Could not confirm the decision. Check the connection and retry.';
    }
  } finally { deciding = approve.disabled = reject.disabled = endButton.disabled = false; }
}
approve.onclick = () => decide(true);
reject.onclick = () => decide(false);
endButton.onclick = async () => {
  if (!connection) return;
  const session = connection;
  monitor?.pause();
  const note = await disconnect(session);
  if (session === connection) finish(note);
};
