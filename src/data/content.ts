import { milestoneSchema, profileSchema, projectsSchema } from './schema.ts';
import { experiments, isExperiment, loadProjects, portfolio, projectUrl } from './projects.ts';

export const profile = profileSchema.parse({
  name: 'Abdullah Ansari',
  role: 'Full-stack developer',
  bio: 'I build web apps with TypeScript and Node.js. I like seeing how much personality I can fit into a few pixels.',
  github: 'https://github.com/trulyabdullah',
  email: 'theabdullahcontact@gmail.com',
  availability: 'Available to join immediately',
  resumePath: '/resume.pdf',
});

export const projects = projectsSchema.parse([...loadProjects(), portfolio]);
export const studies = projectsSchema.parse([...projects, ...experiments]);
export const deck = [...studies].sort((a,b)=>Number(b.featured)-Number(a.featured) || Number(a.sample)-Number(b.sample));

export const history = milestoneSchema.array().parse([
  {
    id: 'filo', kind: 'experience', title: 'Android Testing Intern',
    organization: 'FILO', start: '2025-11', end: '2026-02',
    summary: 'I wrote around 15 end-to-end test scripts with Patrol for FILO’s Flutter app on Android.',
    details: [
      'The tests covered sign-up, sign-in, one-time passwords, onboarding and requests for camera and location permissions.',
      'I ran regression tests locally and on BrowserStack cloud devices. I also tested how the app behaved over a VPN.',
    ],
    skills: ['Android', 'Flutter', 'Patrol', 'BrowserStack', 'End-to-end testing'],
  },
  {
    id: 'btech', kind: 'education', title: 'B.Tech in Computer Science and Engineering',
    organization: 'Jamia Hamdard, New Delhi', start: '2021', end: '2025',
    summary: 'Graduated with a CGPA of 8.78.',
  },
  { id: 'class-xii', kind: 'education', title: 'Class XII', organization: 'CBSE',
    start: '2021', end: '2021', summary: 'Scored 89.8% in the Class XII board exams.' },
  { id: 'class-x', kind: 'education', title: 'Class X', organization: 'CBSE',
    start: '2019', end: '2019', summary: 'Scored 95.6% in the Class X board exams.' },
]);

export const toolkit = {
  Frontend: ['JavaScript', 'TypeScript', 'React', 'Next.js', 'HTML', 'CSS', 'Tailwind CSS'],
  Backend: ['Node.js', 'Express', 'REST APIs', 'PostgreSQL', 'MongoDB', 'Prisma', 'Redis'],
  Testing: ['Android', 'Flutter', 'Patrol', 'BrowserStack', 'Postman'],
};

export const journey = [
  ...history,
  ...studies.map(p => milestoneSchema.parse({
    id: (isExperiment(p) ? 'lab-' : 'project-') + p.slug, kind: 'project',
    title: p.title, organization: p.sample ? 'Sample project' : isExperiment(p) ? 'Lab experiment' : 'Personal project',
    start: p.date, end: p.date, summary: p.summary, evidence: [projectUrl(p)], skills: p.skills,
  })),
].sort((a,b) => (b.end ?? '9999').localeCompare(a.end ?? '9999') || b.start.localeCompare(a.start));

export const skillSlug = (skill: string) => skill.toLowerCase().replaceAll('+', 'plus')
  .replaceAll('#','sharp').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const skills = new Map<string, { label: string; entries: string[] }>();
for (const item of journey) {
  for (const label of item.skills) {
    const key = skillSlug(label);
    if (!key) throw Error('Invalid skill name ' + label);
    if (!skills.has(key)) skills.set(key, { label, entries: [] });
    skills.get(key)!.entries.push(item.id);
  }
}
