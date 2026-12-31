export {};

const skillSet = document.querySelector<HTMLElement>('#skills')!;
const historySet = document.querySelector<HTMLElement>('#journey')!;
const groups = [skillSet, historySet];

function update(section: HTMLElement, value: string) {
  const buttons = [...section.querySelectorAll<HTMLButtonElement>('[data-filter]')];
  if (!buttons.some(b => b.dataset.filter === value)) value = '';
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.filter === value));
  let count = 0;
  for (const entry of section.querySelectorAll<HTMLElement>('[data-match]')) {
    entry.hidden = !!value && !entry.dataset.match!.split(' ').includes(value);
    if (!entry.hidden) count++;
  }
  section.querySelector('.count')!.textContent = count + (count === 1 ? ' result' : ' results');
}

for (const group of groups) {
  group.querySelector<HTMLElement>('.filters')!.hidden = false;
  for (const button of group.querySelectorAll<HTMLButtonElement>('[data-filter]')) {
    button.addEventListener('click', () => {
      const url = new URL(location.href);
      const param = group === skillSet ? 'skill' : 'kind';
      const value = button.dataset.filter || '';
      if (value) url.searchParams.set(param, value);
      else url.searchParams.delete(param);
      url.hash = group.id;
      if (url.href !== location.href) history.pushState(null, '', url);
      update(group, value);
    });
  }
}
function restore() {
  const url = new URL(location.href);
  const target = document.getElementById(url.hash.slice(1));
  const milestone = target instanceof HTMLDetailsElement && historySet.contains(target);
  update(skillSet, url.searchParams.get('skill') || '');
  update(historySet, milestone ? '' : url.searchParams.get('kind') || '');
  if (milestone) {
    target.open = true;
    target.scrollIntoView({ behavior: 'instant', block: 'start' });
  }
}
restore();
addEventListener('popstate', restore);
addEventListener('hashchange', restore);
