export interface SearchEntry {
  title: string;
  url: string;
  tags: string[];
  kind: string;
  body: string;
  sample?: boolean;
}

let pending: Promise<SearchEntry[]> | undefined;
export function getIndex() {
  return pending ??= fetch('/search-index.json').then(async response => {
    if (!response.ok) throw Error('Index unavailable');
    const entries: SearchEntry[] = await response.json();
    if (!Array.isArray(entries) || entries.some(e => !/^\/[a-z0-9./#-]*$/i.test(e.url) || e.url.startsWith('//'))) {
      throw Error('Invalid index');
    }
    return entries;
  }).catch(error => {
    pending = undefined;
    throw error;
  });
}

export const termsFor = (query:string) => [...new Set(query.trim().toLowerCase().slice(0,160)
  .split(/\s+/).filter(Boolean))];

export function search(index: SearchEntry[], terms:string[]) {
  if (!terms.length) return [];
  const results = [];
  for (const entry of index) {
    const title = entry.title.toLowerCase();
    const tags = [...entry.tags,entry.kind].join(' ').toLowerCase();
    const body = entry.body.toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (title.includes(term)) score += 12;
      else if (tags.includes(term)) score += 5;
      else if (body.includes(term)) score += 1;
      else { score = 0; break; }
    }
    if (score) results.push({ entry, score: score + (title === terms.join(' ') ? 20 : 0) });
  }
  return results.sort((a,b) => b.score - a.score).map(r => r.entry);
}

export function excerpt(text:string, terms:string[]) {
  const body = text.toLowerCase();
  const positions = terms.map(t => body.indexOf(t)).filter(i => i >= 0);
  const match = positions.length ? Math.min(...positions) : 0;
  const cut = Math.max(0, match-48);
  const space = text.indexOf(' ',cut);
  const start = cut && space >= cut && space < match ? space+1 : cut;
  const end = start + 175;
  return (start ? '… ' : '') + text.slice(start,end).trim() + (text.length > end ? '…' : '');
}

// Query and content remain text, including punctuation, HTML and code examples.
export function highlight(target:HTMLElement, text:string, terms:string[]) {
  const lower = text.toLowerCase();
  let offset = 0;
  while (offset < text.length) {
    let next = text.length, length = 0;
    for (const term of terms) {
      const pos = lower.indexOf(term, offset);
      if (pos >= 0 && (pos < next || (pos === next && term.length > length))) {
        next = pos;
        length = term.length;
      }
    }
    target.append(text.slice(offset,next));
    if (!length) break;
    const mark = document.createElement('mark');
    mark.textContent = text.slice(next,next+length);
    target.append(mark);
    offset = next + length;
  }
}

export function searchPage(input: HTMLInputElement) {
  const status = document.querySelector<HTMLElement>('#result-count')!;
  const results = document.querySelector<HTMLElement>('#results')!;
  const suggestions = document.querySelector<HTMLElement>('#suggestions')!;
  const retry = document.querySelector<HTMLButtonElement>('#retry')!;
  let version = 0;
  async function render() {
    const id = ++version;
    const terms = termsFor(input.value);
    suggestions.hidden = !!terms.length;
    retry.hidden = true;
    results.replaceChildren();
    status.textContent = terms.length ? 'Searching…' : '';
    if (!terms.length) return;
    try {
      const index = await getIndex();
      if (version !== id) return;
      const hits = search(index, terms);
      status.textContent = hits.length ? hits.length + (hits.length === 1 ? ' match' : ' matches') :
        'No matches. Try a shorter phrase or a skill like TypeScript.';
      for (const item of hits) {
        const link = document.createElement('a');
        link.href = item.url;
        const meta = document.createElement('small');
        meta.className = 'meta';
        meta.textContent = (item.sample ? 'Sample · ' : '') + item.kind;
        const title = document.createElement('strong');
        highlight(title, item.title, terms);
        const detail = document.createElement('p');
        highlight(detail, excerpt(item.body, terms), terms);
        const tags = document.createElement('span');
        highlight(tags, item.tags.join('  ·  '), terms);
        link.append(meta,title,detail,tags);
        results.append(link);
      }
    } catch {
      if (version !== id) return;
      status.textContent = 'Search is unavailable. Check your connection and try again.';
      retry.hidden = false;
    }
  }
  function update() {
    const url = new URL(location.href);
    if (input.value.trim()) url.searchParams.set('q',input.value);
    else url.searchParams.delete('q');
    history.replaceState(null,'',url);
    void render();
  }
  input.addEventListener('input',update);
  input.form!.onsubmit = event => { event.preventDefault(); update(); };
  retry.onclick = render;
  function restore() {
    input.value = new URLSearchParams(location.search).get('q')?.slice(0,160) ?? '';
    void render();
  }
  addEventListener('popstate',restore);
  restore();
}
