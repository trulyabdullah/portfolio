import { profileSchema, projectsSchema } from './schema.ts';

export const profile = profileSchema.parse({
  name: 'Abdullah Ansari',
  role: 'Full-stack developer',
  bio: 'I build web apps and interactive experiments, with a soft spot for the little details.',
  github: 'https://github.com/trulyabdullah',
});

export const projects = projectsSchema.parse([
  {
    slug: 'window-seat', title: 'Window Seat', demoId: 'window-seat',
    summary: 'A seaside view drawn in code. Switch between daylight, sunset and a starry night.',
    role: 'Design and development', skills: ['typescript', 'svg'], status: 'prototype',
    featured: true, draft: false,
  },
  {
    slug: 'pocket-remote', title: 'Pocket Remote', demoId: 'pocket-remote',
    summary: 'A two-screen experiment. Open a controller in a second tab to change the view here.',
    role: 'Design and development', skills: ['typescript', 'cloudflare-d1'], status: 'prototype',
    featured: true, draft: false,
  },
]).filter(project => !project.draft);
