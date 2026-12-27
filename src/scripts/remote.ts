import { isDaylight } from '../../shared/scene.ts';

const [id, token] = location.hash.slice(1).split('.');
history.replaceState(null, '', location.pathname);
const controls = document.querySelector<HTMLElement>('#controls')!;
const status = document.querySelector<HTMLElement>('#remote-status')!;
if (id && token) {
  controls.hidden = false;
  status.textContent = 'Choose a time of day, then check the seaside window in the original tab.';
  const buttons = [...controls.querySelectorAll('button')];
  for (const button of buttons) {
    button.addEventListener('click', async () => {
      const scene = button.dataset.select;
      if (!isDaylight(scene)) return;
      buttons.forEach(b => b.disabled = true);
      try {
        const res = await fetch('/api/pair/select', {
          method: 'POST', signal: AbortSignal.timeout(5000),
          headers: { 'X-Pair-ID': id, 'Authorization': 'Bearer ' + token, 'X-Scene': scene },
        });
        if (!res.ok) {
          status.textContent = 'The session has ended. Open a new controller from the original page.';
          controls.hidden = true;
          return;
        }
        buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
        status.textContent = button.textContent + ' selected. Return to the original tab to see it.';
      } catch {
        status.textContent = 'Could not confirm the change. Try again.';
      } finally {
        buttons.forEach(b => b.disabled = false);
      }
    });
  }
}
