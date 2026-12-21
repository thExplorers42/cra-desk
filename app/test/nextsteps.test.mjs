import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openSteps } from '../src/engine/nextsteps.js';

const view = (name) => JSON.parse(readFileSync(new URL(`./fixtures/ui/${name}.json`, import.meta.url), 'utf8')).case;
const tools = (steps) => steps.filter((s) => s.tool).map((s) => s.tool);

test('open steps: a new case asks for its suggested decisions, grouped by product', () => {
  const steps = openSteps(view('panel-assess'));
  const decide = steps.filter((s) => s.tool === 'record-decision');
  assert.deepEqual(decide.map((s) => s.inputs.product).sort(), ['Branch Router', 'Edge Gateway', 'Wi-Fi 6 Access Point']);
  assert.equal(decide.find((s) => s.inputs.product === 'Branch Router').inputs.versions, '2.8, 3.0');
  assert.ok(!steps.some((s) => /awareness/i.test(s.step)), 'awareness is not raised before a version is affected');
});

test('open steps: an affected case plans the fix through the agent and leaves awareness to a person', () => {
  const v = view('panel-affected');
  for (const f of v.fixes) f.fix = null;
  const steps = openSteps(v);
  const plan = steps.find((s) => s.tool === 'plan-fix');
  assert.equal(plan.inputs.product, 'Branch Router');
  assert.equal(plan.inputs.firmwareVersion, '3.1');
  const aware = steps.find((s) => /awareness/i.test(s.step));
  assert.ok(aware && /a person/.test(aware.who) && !aware.tool);
  assert.ok(steps.some((s) => /Edge Gateway: firmware 4.1 already contains it/.test(s.step) && !s.tool));
});

test('open steps: a running clock offers the next draft; submitting stays with a person; a closed case has none', () => {
  const steps = openSteps(view('panel-case'));
  assert.ok(tools(steps).includes('draft-srp-fields'));
  assert.ok(steps.some((s) => /^Submit/.test(s.step) && !s.tool));
  assert.deepEqual(openSteps(view('panel-closed')), []);
});
