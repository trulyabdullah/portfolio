import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projects, profile } from '../src/data/content.ts';
import { projectsSchema, profileSchema, milestoneSchema } from '../src/data/schema.ts';
import { isDaylight, times } from '../shared/scene.ts';

test('reject duplicate slugs and featured work with no working demo', () => {
  const first = projects[0]!;
  assert.ok(first);
  assert.equal(projectsSchema.safeParse([first, first]).success, false);
  assert.equal(projectsSchema.safeParse([{...first, demoId: undefined}]).success, false);
});

test('validate dates, public links and the scene allowlist', () => {
  assert.equal(profileSchema.safeParse({...profile, github: 'data:text/html,unsafe'}).success, false);
  assert.equal(milestoneSchema.safeParse({
    id: 'work', kind: 'experience', title: 'Role', organization: 'Test',
    start: '2026-02-01', end: '2026-01-01', summary: 'Example', evidence: [],
  }).success, false);
  assert.equal(times.every(isDaylight), true);
  assert.equal(isDaylight('other'), false);
});
