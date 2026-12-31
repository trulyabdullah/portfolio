// Only these reviewed excerpts are shipped. The build tests check them against their files.
export const inspections = {
  deck: {
    name:'Project deck', source:'src/layouts/deck.ts', tokens:['--paper','--blue','--line'],
    note:'Each card is rendered from the same ordered collection as the phone buttons. A selection reveals a card already on this page.',
    snippet:'<div class="deck-stack" aria-live="polite">',
  },
  header: {
    name:'Site header', source:'src/layouts/site.html', tokens:['--paper','--ink'],
    note:'The theme script runs before the stylesheet so a saved colour choice is ready for the first paint.',
    snippet:'<script src="/appearance.js"></script>',
  },
  hero: {
    name:'Homepage hero', source:'src/styles/site.css', tokens:['--blue','--serif'],
    note:'Two flexible columns give the postcard a little extra space. Below 741 pixels the card drops under the introduction.',
    snippet:'grid-template-columns:.95fr 1.05fr;',
  },
  postcard: {
    name:'Seaside postcard', source:'src/scripts/home.ts', tokens:['--blue','--ease'],
    note:'The coast is an inline drawing. Changing one attribute switches the entire scene to a new set of colours.',
    snippet:'art.dataset.time = time;',
  },
  card: {
    name:'Project card', source:'src/layouts/render.ts', tokens:['--blue','--line','--ease'],
    note:'One link wraps the illustration, title and summary. Skill links are siblings so they can open filtered evidence independently.',
    snippet:'<a class="entry-link" href="${projectUrl(p)}">',
  },
  timeline: {
    name:'Journey timeline', source:'src/scripts/about.ts', tokens:['--muted','--blue'],
    note:'Each milestone is a native disclosure. Following a milestone link clears conflicting filters and opens the right entry.',
    snippet:'target.open = true;',
  },
  demo: {
    name:'Project demo', source:'src/layouts/render.ts', tokens:['--paper','--blue'],
    note:'The case study selects a local interactive example by ID. Its illustration is part of the initial HTML.',
    snippet:"PlaygroundShell(p.demoId)",
  },
  grid: {
    name:'Pathfinding demo', source:'src/demos/routes.ts', tokens:['--blue','--soft'],
    note:'The searches record their visits before playback. Pausing the drawing has no effect on either result.',
    snippet:'const rank = (n:number) => cost.get(n)! + remaining(n);',
  },
};
