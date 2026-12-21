import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { caseSteps, lanesOf, exposureMap, addedByMonth } from '../src/engine/progress.js';

const load = (n) => JSON.parse(readFileSync(new URL(`./fixtures/ui/${n}.json`, import.meta.url), 'utf8')).case;
const line = (c) => caseSteps(c).map((s) => `${s.label}:${s.status}`).join(' ');

test('a case shows the steps it really has', () => {
  assert.equal(line(load('panel-assess')), 'Decide:current Fix:unvisited Close:unvisited');
  assert.equal(line(load('panel-affected')).split(' ')[0], 'Decide:visited');
  const reporting = caseSteps(load('panel-case'));
  assert.deepEqual(reporting.map((s) => s.id), ['decide', 'ew', 'notification', 'fix', 'final', 'close']);
  assert.equal(reporting.find((s) => s.status === 'current').id, 'notification', 'the early warning is submitted, the notification is next');
  assert.ok(caseSteps(load('panel-closed')).every((s) => s.status !== 'current'), 'a closed case has no current step');
});

test('a case decided not affected has only Decide and Close', () => {
  const c = load('panel-closed');
  assert.deepEqual(caseSteps({ ...c, closedAt: null, state: 'not_affected' }).map((s) => [s.id, s.status]), [['decide', 'visited'], ['close', 'current']]);
});

test('lanes carry each stage with its due time or what it waits for', () => {
  const [lane] = lanesOf('CRA-5', load('panel-waiting').notifications);
  assert.equal(lane.title, 'Branch Router');
  assert.deepEqual(lane.marks.map((m) => [m.key, m.state, Boolean(m.at)]), [['ew', 'done', true], ['notification', 'open', true], ['final', 'waiting', false]]);
});

test('the exposure map groups versions by product', () => {
  const map = exposureMap(load('panel-assess').rows);
  assert.deepEqual(map.map((p) => [p.product, p.versions.map((v) => v.standing)]), [['Edge Gateway', ['in_range', 'clear']], ['Branch Router', ['in_range', 'in_range', 'clear']], ['Wi-Fi 6 Access Point', ['in_range', 'clear']]]);
});

test('CVEs per month: twelve months, with empty months as 0', () => {
  const m = addedByMonth(['2026-12-01', '2026-12-20', '2026-10-05', '2024-01-01', null], new Date('2026-12-22T00:00:00Z'));
  assert.equal(m.length, 12);
  assert.deepEqual([m[0], m[9], m[10], m[11]], [{ month: '2026-01', n: 0 }, { month: '2026-10', n: 1 }, { month: '2026-11', n: 0 }, { month: '2026-12', n: 2 }]);
});
