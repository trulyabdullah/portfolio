import { z } from 'zod';

const text = z.string().trim().min(1);
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const date = z.iso.date();
const link = z.url({ protocol: /^https?$/ });

export const profileSchema = z.object({
  name: text, role: text, bio: text,
  github: link, email: z.email().optional(), availability: text.optional(),
  resumePath: z.literal('/resume.pdf').optional(),
});

const projectSchema = z.object({
  slug, title: text, summary: text, role: text, skills: z.array(slug).nonempty(),
  featured: z.boolean(), draft: z.boolean(), status: z.enum(['prototype', 'released']),
  demoId: z.enum(['window-seat', 'pocket-remote']).optional(),
  source: link.optional(), shippedAt: date.optional(),
}).refine(p => p.demoId || (!p.featured && p.source), 'Project is missing a demo or source')
  .refine(p => p.status !== 'released' || p.shippedAt, 'Released projects need a date');

export const projectsSchema = z.array(projectSchema)
  .refine(arr => new Set(arr.map(p => p.slug)).size === arr.length, 'Duplicate project slug');

export const milestoneSchema = z.object({
  id: slug, kind: z.enum(['education', 'experience', 'project', 'learning']),
  title: text, organization: text, start: date, end: date.nullable(), summary: text,
  evidence: z.array(link),
}).refine(m => !m.end || m.start <= m.end, 'End precedes start');

const article = z.object({
  slug, title: text, body: text, tags: z.array(slug), draft: z.boolean(),
  publishedAt: date, updatedAt: date,
});
export const writingSchema = z.discriminatedUnion('kind', [
  article.extend({ kind: z.literal('post') }),
  article.extend({ kind: z.literal('thought') }),
  article.extend({ kind: z.literal('note'), related: z.array(slug), maturity: text }),
]).refine(item => item.publishedAt <= item.updatedAt, 'Update precedes publication');
