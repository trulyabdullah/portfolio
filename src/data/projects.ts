import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { projectsSchema, type Project } from './schema.ts';

export function loadProjects(root = 'src/data/projects', target = process.env.SITE_TARGET ?? 'local'): Project[] {
  if (!existsSync(root)) return [];
  const published = [];
  for (const file of readdirSync(root).sort()) {
    if (!file.endsWith('.json')) continue;
    const item = JSON.parse(readFileSync(join(root, file), 'utf8'));
    if (item.draft === true || (item.sample && target !== 'local')) continue;
    if (item.demoId) throw Error(file + ' uses a reserved Lab ID');
    published.push({ ...item, slug: file.slice(0, -5) });
  }
  const projects = projectsSchema.parse(published);
  for (const p of projects) {
    if (p.cover && !existsSync(join('public', p.cover))) throw Error('Missing cover for ' + p.slug);
  }
  return projects.sort((a,b) => b.date.localeCompare(a.date));
}

export const isExperiment = (p: Project) => !!p.demoId && p.demoId !== 'portfolio';
export const projectUrl = (p: Project) => `/${isExperiment(p) ? 'lab' : 'projects'}/${p.slug}/`;

export const portfolio = projectsSchema.parse([{
  slug: 'portfolio', title: 'This portfolio', demoId: 'portfolio', date: '2026-12-29',
  summary: 'Lift the cover on a project card. Inspect its size, change the ink and try a different motion curve.',
  role: 'Design and development', skills: ['TypeScript', 'CSS', 'Vite'], status: 'in progress',
  featured: true, draft: false,
  caseStudy: {
    problem: 'How can a visitor see the decisions behind a page while they’re still using it?',
    constraints: 'The hiring pages need to work with scripts off. Inspection should be optional and show only details chosen for publication.',
    flow: ['Static HTML', 'Component ID', 'Public notes', 'Live measurements'],
    hardest: 'A screenshot of a desktop layout tells a phone user very little. Even a measurement taken when the inspector opens can go stale after a font loads.',
    approach: 'I mark components in the HTML, watch the selected element for size changes and read its current bounding box. The notes come from a short list of reviewed snippets.',
    outcome: 'Resize the window with the card selected and its dimensions change. The same card still opens its case study with scripts disabled.',
    lesson: 'Keeping preview values on the component makes it easy to undo an experiment without touching a visitor’s saved theme.',
  },
}])[0]!;

export const experiments = projectsSchema.parse([
  {
    slug: 'pathfinding', title: 'Pathfinding', demoId: 'pathfinding', date: '2026-12-29',
    summary: 'Help a cat reach a paper plane. Move walls and compare how much of the map two shortest-path algorithms explore.',
    role: 'Design and development', skills: ['TypeScript', 'Algorithms', 'Accessibility'], status: 'prototype',
    featured: true, draft: false,
    caseStudy: {
      problem: 'Two searches can find the same shortcut and do very different amounts of work. How do you see the difference?',
      constraints: 'Each move costs one step. The cat can move up, down, left or right. Both searches get exactly the same walls.',
      flow: ['Grid', 'Neighbour cells', 'Search order', 'Shortest route'],
      hardest: 'Comparing two animation durations mixes up the search with the speed of the screen. Counting every cell added to a queue can count one cell more than once.',
      approach: 'I count each cell when it leaves the queue for inspection. Breadth-first search spreads evenly. A* adds the horizontal and vertical distance still to go to the steps taken so far.',
      outcome: 'Clear the walls and compare the counts. A* heads straight for the plane while breadth-first search visits cells on both sides of the cat.',
      lesson: 'Blocking the plane exposes a limit of that advantage. Both methods have to exhaust the reachable area to prove there is no path.',
    },
  },
  {
    slug: 'window-seat', title: 'Window Seat', demoId: 'window-seat', date: '2026-12-27',
    summary: 'Three times of day, one coastline. Change the light without downloading another image.',
    role: 'Design and development', skills: ['TypeScript', 'SVG', 'CSS'], status: 'prototype',
    featured: false, draft: false,
    caseStudy: {
      problem: 'I wanted a window you could look through even before the page finished loading its scripts.',
      constraints: 'The coast had to stay sharp on a phone and scale up on a desktop. Each time of day needed its own colours.',
      flow: ['Seeded drawing', 'Pixel grid', 'SVG paths', 'CSS palette'],
      hardest: 'A shape for each of the 44,160 pixels would put thousands of elements in the page. Drawing in a canvas alone would leave an empty frame with JavaScript disabled.',
      approach: 'At build time I scan each row, join adjacent pixels of the same colour and group the runs into paths. The browser changes the palette and moves a few independent layers.',
      outcome: 'The static HTML already contains the coastline. Switching from midday to sunset makes no image requests.',
      lesson: 'Drawing the permanent background once left room to animate the small details independently.',
    },
  },
  {
    slug: 'pocket-remote', title: 'Pocket Remote', demoId: 'pocket-remote', date: '2026-12-27',
    summary: 'Pair two screens with a QR code and turn a phone into a project controller.',
    role: 'Design and development', skills: ['TypeScript', 'Cloudflare Workers', 'SQL', 'D1'], status: 'prototype',
    featured: false, draft: false,
    caseStudy: {
      problem: 'How can I walk someone through a few projects without handing them the laptop?',
      constraints: 'The controller gets two minutes and can only select published cards or reveal their details. The laptop controls keep working throughout.',
      flow: ['QR invite', 'Code check', 'Host approval', 'Project selection'],
      hardest: 'Two phones can scan the same code. Only one can claim it, and the laptop still needs a way to reject an unexpected connection.',
      approach: 'A single database update consumes the invitation. Both screens show a matching code before the host approves. The controller sends the whole selection with a sequence number so a late message cannot undo a newer choice.',
      outcome: 'The project cards stay on the page. The host reads the latest selection once a second while visible. Disconnecting ends access even if the controller stays open.',
      lesson: 'A project ID and a flag for the extra detail are enough. Each screen renders its own layout from the same list.',
    },
  },

  ...([
    ['sorting','Sorting','Compare two ways of putting the same set of bars in order. Which makes fewer comparisons?', 'Algorithms'],
    ['particles','Particles','Pull a cloud of sparks into orbit or push it away. Move the centre of force to draw a new trail.', 'Canvas'],
    ['terrain','Terrain','Build an island from layers of noise. Raise the tide to see which ridges stay connected.', 'Canvas'],
    ['shader','Tidal light','Mix two sets of ripples into a moving print. Change their spacing, colour and phase.', 'WebGL'],
    ['illusions','Optical illusions','Trust your eyes, then check the geometry. Two small experiments in how context changes perception.', 'Perception'],
    ['search','Search engine','Look inside a tiny search engine. Follow a word from the index to its place in the results.', 'Algorithms'],
  ] as const).map(([slug,title,summary,skill])=>({
    slug,title,summary,demoId:slug,date:'2026-12-29',role:'Design and development',
    skills:['TypeScript',skill],status:'prototype',featured:false,draft:false,
  })),
]);
