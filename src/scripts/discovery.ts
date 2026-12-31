import { getIndex, highlight, search, searchPage, termsFor, type SearchEntry } from './search.ts';
import { saved, save, setTheme, setAccent, toggleMotion, reduced } from './preferences.ts';

const palette = document.querySelector<HTMLDialogElement>('#palette')!;
const help = document.querySelector<HTMLDialogElement>('#key-help')!;
const settings = document.querySelector<HTMLDialogElement>('#preferences')!;
const commands = document.querySelector<HTMLInputElement>('#commands')!;
const options = document.querySelector<HTMLElement>('#options')!;
const status = document.querySelector<HTMLElement>('#palette-status')!;
const full = document.querySelector<HTMLAnchorElement>('#all-results')!;
const clear = document.querySelector<HTMLButtonElement>('#clear-recent')!;
const keys = document.querySelector<HTMLInputElement>('#single-keys')!;
const find = document.querySelector<HTMLButtonElement>('#find')!;
const query = document.querySelector<HTMLInputElement>('#query');
if (query) searchPage(query);

function historyPaths():string[] {
  try {
    const paths:unknown = JSON.parse(saved('recent') || '[]');
    if (Array.isArray(paths)) return paths.filter(p => typeof p === 'string' && /^\/([a-z0-9-]+\/)*$/.test(p));
  } catch { /* Discard unreadable history. */ }
  return [];
}
function remember() {
  const route = document.body.dataset.route;
  if (route) save('recent', JSON.stringify([...new Set([route, ...historyPaths()])].slice(0,8)));
}
remember();
addEventListener('pageshow', event => { if (event.persisted) remember(); });

const switches = document.querySelectorAll<HTMLButtonElement>('[data-inspector]');
let disable: (()=>void) | undefined;
let loading = false;
async function inspect(target?:HTMLElement) {
  if (disable) return disable();
  if (loading) return;
  const origin = document.activeElement;
  const originalScroll = scrollY;
  document.querySelector('#tool-error')!.textContent = '';
  loading = true;
  try {
    const { mount } = await import('./inspector.ts');
    const cleanup = mount(target, () => disable?.());
    dispatchEvent(new Event('inspected'));
    switches.forEach(b=>b.setAttribute('aria-checked','true'));
    disable = () => {
      cleanup();
      switches.forEach(b=>b.setAttribute('aria-checked','false'));
      disable = undefined;
      window.scrollTo({top:originalScroll,behavior:'instant'});
      if (origin instanceof HTMLElement) origin.focus({preventScroll:true});
    };
  } catch {
    document.querySelector('#tool-error')!.textContent = 'Inspector unavailable. Check your connection and try again.';
  } finally { loading = false; }
}
switches.forEach(button => {
  button.hidden = false;
  const demo = button.closest('[data-demo="portfolio"]');
  if (demo) demo.querySelector('.instructions')!.textContent = 'Inspect the card, try plum ink, then reset the preview.';
  button.onclick = () => inspect(button.closest('[data-demo]')?.querySelector<HTMLElement>('[data-inspect="card"]') ?? undefined);
});

function open(sheet:HTMLDialogElement) {
  if (palette.open) palette.close();
  sheet.showModal();
}
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-settings],[data-help]')) {
  button.hidden = false;
  button.onclick = () => open(button.hasAttribute('data-help') ? help : settings);
}
for (const sheet of [palette,help,settings]) {
  sheet.querySelector<HTMLButtonElement>('[data-dismiss]')!.onclick = () => sheet.close();
  sheet.addEventListener('click', e => {
    if (e.target !== sheet) return;
    const box = sheet.getBoundingClientRect();
    if (e.clientX < box.left || e.clientY < box.top || e.clientX > box.right || e.clientY > box.bottom) sheet.close();
  });
}

type Choice = { title:string; type:string; run:()=>void; keywords?:string };
function actions():Choice[] {
  const list:Choice[] = [];
  function add(title:string, run:()=>void, keywords = '') { list.push({ title, type:'Action', run, keywords }); }
  add('Under the hood · ' + (disable ? 'Turn off' : 'Inspect components'), () => inspect(), 'developer mode dev tools');
  add('Appearance', () => open(settings), 'settings color colour');
  add('Keyboard shortcuts', () => open(help), 'help ?');
  for (const mode of ['Light','Dark','System']) add(mode+' theme', () => setTheme(mode.toLowerCase()));
  for (const color of ['Blue','Forest','Plum']) add(color+' accent', () => setAccent(color.toLowerCase()), 'color colour');
  if (!reduced.matches) add(document.documentElement.dataset.still ? 'Resume motion' : 'Pause motion', toggleMotion);
  add('Full search', () => location.assign('/search/'));
  if (commands.value.trim().toLowerCase()==='terminal') add('Terminal',()=>dispatchEvent(new Event('terminal')));
  if (/^badges?$/i.test(commands.value.trim())) add('Badges',()=>dispatchEvent(new Event('badges')));
  return list;
}

let index:SearchEntry[] = [];
let choices:Choice[] = [];
let selected = 0;
let state = '';
function select(i:number) {
  if (!choices.length) return;
  options.children[selected]?.setAttribute('aria-selected','false');
  selected = (i + choices.length) % choices.length;
  const active = options.children[selected]!;
  commands.setAttribute('aria-activedescendant', active.id);
  active.setAttribute('aria-selected','true');
  active.scrollIntoView({block:'nearest', behavior:'instant'});
}
function activate(i:number) {
  if (!choices[i]) return;
  palette.close();
  choices[i]!.run();
}
function render() {
  const terms = termsFor(commands.value);
  const recents = historyPaths().map(url => index.find(e => e.url === url)).filter(e=>!!e);
  const label = (entry:SearchEntry, type=entry.kind):Choice => ({
    title: entry.title, type:(entry.sample ? 'Sample · ' : '') + type, run:()=>location.assign(entry.url),
  });
  const actionsForQuery = actions().filter(a => terms.every(t => (a.title+' '+a.keywords).toLowerCase().includes(t)));
  choices = terms.length ? [...actionsForQuery, ...search(index,terms).map(e => label(e))] : [
    ...recents.map(e=>label(e,'Recent')),
    ...actionsForQuery,
    ...index.filter(e=>!recents.includes(e)).map(e=>label(e)),
  ];
  clear.hidden = !recents.length;
  full.href = terms.length ? '/search/?'+new URLSearchParams({q:commands.value.trim()}) : '/search/';
  status.textContent = state || (choices.length ? '' : 'No matches. Try a page name or a topic.');
  commands.removeAttribute('aria-activedescendant');
  options.replaceChildren();
  choices.forEach((choice,i) => {
    const row = document.createElement('div');
    row.id = 'choice-'+i;
    row.role = 'option';
    row.setAttribute('aria-selected','false');
    const name = document.createElement('span');
    highlight(name, choice.title, terms);
    const category = document.createElement('small');
    category.textContent = choice.type;
    row.append(name,category);
    row.onclick = () => activate(i);
    options.append(row);
  });
  options.scrollTop = 0;
  select(0);
}
async function showPalette() {
  commands.value = '';
  state = index.length ? '' : 'Loading pages…';
  palette.showModal();
  commands.focus();
  render();
  if (index.length) return;
  try {
    index = await getIndex();
    state = '';
  } catch { state = 'Couldn’t load pages. Reopen to retry.'; }
  if (palette.open) render();
}
commands.oninput = render;
commands.onkeydown = e => {
  if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.key === 'Enter') { e.preventDefault(); activate(selected); }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    select(selected + (e.key === 'ArrowDown' ? 1 : -1));
  }
};
clear.onclick = () => {
  save('recent');
  render();
  status.textContent = 'History cleared.';
  commands.focus();
};
find.hidden = false;
find.onclick = showPalette;
keys.checked = saved('singleKeys') !== 'off';
addEventListener('localreset',()=>{ keys.checked=true; });
keys.onchange = () => save('singleKeys',keys.checked ? undefined : 'off');
addEventListener('pageshow',event=>{
  if (event.persisted) keys.checked = saved('singleKeys') !== 'off';
});
let prefixUntil = 0;
addEventListener('keydown', e => {
  const target = e.target;
  const prefix = performance.now() < prefixUntil;
  prefixUntil = 0;
  if (!(target instanceof Element) || e.isComposing || e.defaultPrevented || e.repeat || e.altKey ||
      target.closest('input, textarea, [contenteditable], [role=textbox]') || document.querySelector('dialog[open]')) return;
  if (e.ctrlKey || e.metaKey) {
    if (e.key.toLowerCase()==='k' && e.ctrlKey !== e.metaKey && !e.shiftKey) {
      e.preventDefault();
      void showPalette();
    }
    return;
  }
  if (!keys.checked || target.closest('a,button,summary,select,video,audio,[role],[tabindex]:not([tabindex="-1"])')) return;
  if (e.key === '?') { e.preventDefault(); open(help); return; }
  if (e.shiftKey) return;
  if (e.key === 'g') prefixUntil = performance.now() + 1200;
  else if (prefix && /^[a-z]$/.test(e.key)) document.querySelector<HTMLAnchorElement>('[data-go="'+e.key+'"]')?.click();
});
