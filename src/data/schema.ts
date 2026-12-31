import { z } from 'zod';

const text = z.string().trim().min(1);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const date = z.iso.date();
// Keep a résumé's precision. A graduation year does not imply a specific day.
const period = z.union([date, z.string().regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/)]);
const link = z.url({ protocol: /^https?$/ });

export const profileSchema = z.object({
  name: text, role: text, bio: text,
  github: link, email: z.email(), availability: text,
  resumePath: z.literal('/resume.pdf'), linkedin: link.optional(),
});

const projectSchema = z.object({
  slug, title: text, summary: text, role: text, skills: z.array(text).nonempty(),
  featured: z.boolean().default(false), draft: z.literal(false), date,
  sample: z.boolean().default(false),
  status: z.enum(['in progress', 'prototype', 'released']),
  demoId: z.enum(['window-seat', 'pocket-remote', 'portfolio', 'pathfinding', 'sorting', 'particles', 'terrain', 'shader', 'illusions', 'search']).optional(),
  source: link.optional(), live: link.optional(),
  cover: z.string().regex(/^\/[a-zA-Z\d/_-]+\.(png|jpe?g|webp|avif)$/).optional(),
  caseStudy: z.object({
    problem: text, constraints: text, flow: z.array(text).min(2),
    hardest: text, approach: text, outcome: text, lesson: text,
  }).optional(),
}).refine(p => !p.featured || p.demoId || p.live, 'Featured work needs a working demo')
  .refine(p => p.demoId || p.caseStudy || p.live || p.source, 'Add a case study, demo or public link');

export type Project = z.infer<typeof projectSchema>;
export const projectsSchema = z.array(projectSchema)
  .refine(arr => new Set(arr.map(p => p.slug)).size === arr.length, 'Duplicate project slug');

export const milestoneSchema = z.object({
  id: slug, kind: z.enum(['education', 'experience', 'project', 'learning']),
  title: text, organization: text, start: period, end: period.nullable(), summary: text,
  details: z.array(text).default([]),
  evidence: z.array(z.union([link, z.string().regex(/^\/[a-z0-9-]+\/[a-z0-9-]+\/$/)])).default([]),
  skills: z.array(text).default([]),
}).refine(m => !m.end || m.start <= m.end, 'End precedes start');
export type Milestone = z.infer<typeof milestoneSchema>;

const article = z.object({
  slug, title: text, body: text, tags: z.array(slug).nonempty(), draft: z.boolean(), sample:z.boolean().default(false),
  publishedAt: date, updatedAt: date,
});
export const writingSchema = z.discriminatedUnion('kind', [
  article.extend({ kind: z.literal('post') }),
  article.extend({ kind: z.literal('thought') }),
  article.extend({ kind: z.literal('note'), related: z.array(slug), maturity: text }),
]).refine(item => item.publishedAt <= item.updatedAt, 'Update precedes publication');
