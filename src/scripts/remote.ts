import { parseInvitation, type Credentials, type PairState, type Phone, type Selection } from '../../shared/pair.ts';
import { api, controls, deck, disconnect, endButton, get, message, watch, ended } from './pair-client.ts';

const status = get('#remote-status');
const code = get('.pair-code');
const back = get('#back-to-deck');
const panel = get('#controls');
const slides = deck(send);
let session:Credentials|undefined;
let monitor:ReturnType<typeof watch>|undefined;
let seq = 0;

function finish(note:string) {
  monitor?.stop();
  session = monitor = undefined;
  code.textContent = '';
  code.hidden = panel.hidden = endButton.hidden = true;
  back.hidden = false;
  status.textContent = note;
}
function approved(data:PairState) {
  if (data.state !== 'active') {
    const note = 'Check this code on the other screen and approve there.';
    if (status.textContent !== note) status.textContent = note;
    return;
  }
  if (!slides.render(data)) return finish('The deck has changed. Open a fresh invitation.');
  seq = data.seq;
  code.hidden = true;
  code.textContent = '';
  panel.hidden = false;
  status.textContent = 'Approved. Choose a project to show on the other screen.';
}
async function claim(login:Credentials) {
  status.textContent = 'Checking the invitation…';
  try {
    const data = await api<Phone>('claim',login);
    session = {id:login.id,key:data.phone};
    code.textContent = data.code!;
    code.hidden = endButton.hidden = false;
    back.hidden = true;
    approved(data);
    monitor = watch(session,data,'phone',approved,seconds=>{
      status.textContent = 'Connection interrupted. Retrying in '+seconds+' s.';
    },finish);
  } catch (error) { finish(message(error)+' Ask for a new invitation.'); }
}
async function send(next:Selection) {
  if (!session) return;
  const current = session;
  controls.forEach(control=>control.disabled = true);
  try {
    const data = await api<PairState>('select',current,{...next,seq:++seq});
    if (current !== session) return;
    slides.render(data);
    status.textContent = 'Selection sent.';
  } catch (error) {
    if (current !== session) return;
    if (ended(error)) finish(message(error));
    else status.textContent = 'Selection unconfirmed. '+message(error);
  } finally { controls.forEach(control=>control.disabled = false); }
}
endButton.onclick = async () => {
  if (!session) return;
  monitor?.pause();
  finish(await disconnect(session));
};
// A scanner can reuse this tab. Fragment-only navigation does not reload the page.
let claiming = false;
async function receiveInvitation() {
  const invitation = parseInvitation(location.hash);
  history.replaceState(null,'',location.pathname);
  if (!invitation || session || claiming) return;
  claiming = true;
  try { await claim(invitation); }
  finally { claiming = false; }
}
addEventListener('hashchange',receiveInvitation);
void receiveInvitation();
