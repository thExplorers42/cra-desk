// Render smoke test for the three UI Kit screens (admin page, case panel, CRA overview).
// The screens are bundled with esbuild against test doubles of @forge/react and @forge/bridge, then
// rendered with react-test-renderer from answers the real backend gave on the development site
// (test/fixtures/ui, captured by scripts/capture-ui-fixtures.sh). Every button is clicked, and the
// buttons that appear after a click (modals) are clicked too. Any exception, React warning or
// DynamicTable key problem fails the test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import TestRenderer from 'react-test-renderer';

const { act } = TestRenderer;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const app = fileURLToPath(new URL('..', import.meta.url));
const outDir = `${app}node_modules/.cache/cra-ui-test`;
const fixture = (name) => JSON.parse(readFileSync(`${app}test/fixtures/ui/${name}.json`, 'utf8'));

mkdirSync(outDir, { recursive: true });
const bundles = {};
async function bundle(screen) {
  if (bundles[screen]) return bundles[screen];
  const outfile = `${outDir}/${screen}.mjs`;
  await build({
    entryPoints: [`${app}src/frontend/${screen}.jsx`],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile,
    external: ['react'],
    alias: { '@forge/react': `${app}test/ui/forge-react-mock.jsx`, '@forge/bridge': `${app}test/ui/forge-bridge-mock.js` },
    jsx: 'transform',
    logLevel: 'silent',
  });
  bundles[screen] = pathToFileURL(outfile).href;
  return bundles[screen];
}

let run = 0;
const settle = async () => {
  for (let i = 0; i < 6; i += 1) await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
};

/** Render a screen with an invoke() handler. Returns the renderer and the problems logged. */
async function render(screen, invoke, productContext = {}) {
  const problems = [];
  const original = console.error;
  console.error = (...args) => problems.push(args.map(String).join(' ').slice(0, 300));
  globalThis.__forge = { invoke, productContext, listeners: [] };
  run += 1;
  await import(`${await bundle(screen)}?run=${run}`);
  const element = globalThis.__forge.rendered;
  let r;
  try {
    await act(async () => { r = TestRenderer.create(element); });
    await settle();
  } finally {
    console.error = original;
  }
  return { r, problems, restore: () => { console.error = original; } };
}

function textOf(node) {
  if (node === null || node === undefined) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(textOf).join(' ');
  return textOf(node.children);
}

const buttons = (r) => r.root.findAll((n) => (n.type === 'Button' || n.type === 'LoadingButton') && typeof n.props.onClick === 'function');
/** Text of React children (from props, so it works on any instance found in the current tree). */
function elText(x) {
  if (x === null || x === undefined || typeof x === 'boolean') return '';
  if (typeof x === 'string' || typeof x === 'number') return String(x);
  if (Array.isArray(x)) return x.map(elText).join('');
  return x.props ? elText(x.props.children) : '';
}
const label = (b) => elText(b.props.children);

async function click(r, b) {
  const problems = [];
  const original = console.error;
  console.error = (...args) => problems.push(args.map(String).join(' ').slice(0, 300));
  try {
    await act(async () => { await b.props.onClick(); });
    await settle();
  } finally {
    console.error = original;
  }
  return problems;
}

/** Click every button (fresh render each time), then every new button the click revealed. */
async function clickEverything(screen, invoke, productContext) {
  const base = await render(screen, invoke, productContext);
  assert.deepEqual(base.problems, [], `${screen}: problems on first render`);
  const count = buttons(base.r).length;
  const seen = [];
  for (let i = 0; i < count; i += 1) {
    const a = await render(screen, invoke, productContext);
    const before = new Set(buttons(a.r).map(label));
    const b = buttons(a.r)[i];
    const name = label(b);
    const p1 = await click(a.r, b);
    assert.deepEqual(p1, [], `${screen}: problems after clicking "${name}"`);
    seen.push(name);
    const after = buttons(a.r).map((x, j) => [label(x), j]);
    const revealed = after.filter(([l]) => !before.has(l));
    for (const [, j] of revealed) {
      const c = await render(screen, invoke, productContext);
      await click(c.r, buttons(c.r)[i]);
      const inner = buttons(c.r)[j];
      if (!inner) continue;
      const innerName = label(inner);
      const p2 = await click(c.r, inner);
      assert.deepEqual(p2, [], `${screen}: problems after "${name}" then "${innerName}"`);
      seen.push(`${name} > ${innerName}`);
    }
  }
  return { text: textOf(base.r.toJSON()), seen };
}

/* ----------------------------------------------------------- case panel -- */

const caseFixture = fixture('panel-case');
const drafts = { ew: fixture('panel-draft-ew'), notification: fixture('panel-draft-notification'), final: fixture('panel-draft-final') };

function panelInvoke(getCase) {
  return async (name, payload = {}) => {
    if (name === 'getCase') return getCase;
    if (name === 'getDraft') return drafts[payload.stage] || drafts.ew;
    if (name === 'getReply') return { text: 'Hello,\n\nBranch Router firmware 3.0 is affected.', basis: ['Branch Router 3.0: decided affected'], toCheck: [], to: 'Lena', reportKey: 'CRA-6' };
    return getCase; // every change answers with the fresh case state
  };
}

test('case panel: an affected case with a running clock renders, and every button works', async (t) => {
  const { text, seen } = await clickEverything('panel', panelInvoke(caseFixture));
  t.diagnostic(`clicked ${seen.length}: ${seen.join(' | ')}`);
  for (const s of ['CVE-2026-52910', 'Vulnerability notification', 'Branch Router', 'Early warning', 'Final report', 'Exposure', 'Evidence', 'History']) {
    assert.ok(text.includes(s), `panel text should include "${s}"`);
  }
  assert.ok(seen.length >= 10, `expected to click at least 10 buttons, clicked ${seen.length}`);
});

test('case panel: a new case that needs assessment renders, and every button works', async (t) => {
  const { text, seen } = await clickEverything('panel', panelInvoke(fixture('panel-assess')));
  t.diagnostic(`clicked ${seen.length}: ${seen.join(' | ')}`);
  for (const s of ['Needs assessment', '4 versions to decide', 'Branch Router 3.0', 'Exposure']) {
    assert.ok(text.includes(s), `panel text should include "${s}"`);
  }
  assert.ok(!text.includes('Reporting'), 'a new case is not reporting');
  // The Exposure tab leads with one line, says the shared code-presence reason once, and keeps each verdict short.
  assert.ok(text.includes('4 in range · 2 have the fix · 1 not shipped yet'), 'the exposure summary line');
  assert.equal(text.split('net/core/filter.c is core networking').length - 1, 1, 'the code-presence reason is said once');
  assert.ok(text.includes('Fixed in kernel 6.12.94'), 'a short finding per version in range');
  assert.ok(!text.includes('No decision needed'), 'the table lists only versions a person decides');
});

test('case panel: awareness for another product does not offer a product whose clocks already run', async () => {
  const { r } = await render('panel', panelInvoke(caseFixture));
  const add = buttons(r).find((b) => label(b) === 'Record awareness for another product');
  assert.ok(add, `the case offers awareness for another product; buttons: ${buttons(r).map(label).join(' | ')}`);
  assert.deepEqual(await click(r, add), []);
  const boxes = Object.fromEntries(r.root.findAll((x) => x.type === 'Checkbox').map((b) => [b.props.value, b.props]));
  assert.deepEqual(Object.keys(boxes).sort(), ['Branch Router', 'Edge Gateway', 'Wi-Fi 6 Access Point']);
  assert.equal(boxes['Branch Router'].isDisabled, true, 'Branch Router already has its clocks running');
  assert.equal(boxes['Branch Router'].isChecked, false);
  assert.equal(boxes['Branch Router'].label, 'Branch Router (clocks already running)');
  for (const p of ['Edge Gateway', 'Wi-Fi 6 Access Point']) {
    assert.equal(boxes[p].isDisabled, false, `${p} can be chosen`);
    assert.equal(boxes[p].isChecked, false, `${p} is not preselected: adding a product is a deliberate choice`);
  }
  const basis = r.root.findAll((x) => x.type === 'TextArea' && x.props.id === 'basis')[0];
  assert.equal(basis.props.value, '', 'the basis is not prefilled from the report about Branch Router');
  // A US browser showed "12/21/2026" and "7:01 AM" beside "due 22 Dec 2026 at 07:01 CET".
  const [date] = r.root.findAll((x) => x.type === 'DatePicker' && x.props.id === 'aware');
  const [time] = r.root.findAll((x) => x.type === 'TimePicker');
  assert.equal(date && date.props.dateFormat, 'D MMM YYYY', 'the date reads like the rest of the app, whatever the browser locale');
  assert.equal(time && time.props.timeFormat, 'HH:mm', 'the time is 24-hour, like the deadlines under it');
});

test('case panel: the first awareness preselects the product the customer report names, and starts from that report', async () => {
  const { r } = await render('panel', panelInvoke(fixture('panel-affected')));
  const rec = buttons(r).find((b) => label(b) === 'Record awareness');
  assert.ok(rec, `an affected case without clocks offers Record awareness; buttons: ${buttons(r).map(label).join(' | ')}`);
  assert.deepEqual(await click(r, rec), []);
  const boxes = Object.fromEntries(r.root.findAll((x) => x.type === 'Checkbox').map((b) => [b.props.value, b.props]));
  assert.deepEqual(Object.keys(boxes).sort(), ['Branch Router', 'Edge Gateway', 'Wi-Fi 6 Access Point']);
  assert.equal(boxes['Branch Router'].isChecked, true, 'CRA-6 names Branch Router');
  for (const p of ['Edge Gateway', 'Wi-Fi 6 Access Point']) {
    assert.equal(boxes[p].isChecked, false, `${p} is not named by any evidence`);
    assert.equal(boxes[p].isDisabled, false, `${p} can still be added`);
  }
  const basis = r.root.findAll((x) => x.type === 'TextArea' && x.props.id === 'basis')[0];
  assert.ok(basis.props.value.startsWith('CRA-6: Two Branch Router units on firmware 3.0 were rooted'), `basis: ${basis.props.value.slice(0, 80)}`);
});

test('case panel: the SRP fields of a stage show sources and agent drafts', async () => {
  const { r } = await render('panel', panelInvoke(caseFixture));
  const prepare = buttons(r).find((b) => /prepare|fields|review/i.test(label(b)));
  assert.ok(prepare, `a button opens the stage fields; buttons: ${buttons(r).map(label).join(' | ')}`);
  await click(r, prepare);
  const text = textOf(r.toJSON());
  assert.ok(text.includes('General information'), 'the stage fields modal lists General information');
});

test('case panel: report, closed and empty work items, and a failing backend', async () => {
  const report = await clickEverything('panel', panelInvoke(fixture('panel-report')));
  assert.ok(report.text.includes('CRA-5'), 'the report panel names the linked case');
  assert.ok(report.seen.includes('Answer the customer > Send to customer'), `the reply can be sent from the report: ${report.seen.join(' | ')}`);
  const closed = await clickEverything('panel', panelInvoke(fixture('panel-closed')));
  assert.ok(/closed/i.test(closed.text), 'a closed case says it is closed');
  assert.ok(closed.text.includes('4 in range without the vulnerable code · 2 have the fix · 1 not shipped yet'), 'the ebtables case summary line');
  assert.ok(closed.text.includes('Vulnerable code: net/bridge/netfilter/ebt_snat.c is ebtables'), 'the ebtables reason, once');
  const none = await render('panel', panelInvoke({ mode: 'none', message: 'Early Warning has nothing on this work item.' }));
  assert.ok(textOf(none.r.toJSON()).includes('nothing on this work item'));
  const failing = await render('panel', async () => ({ error: 'The case could not be read.' }));
  assert.deepEqual(failing.problems, []);
  assert.ok(textOf(failing.r.toJSON()).includes('The case could not be read.'));
});

/* ----------------------------------------------------------- admin page -- */

function adminInvoke(status) {
  return async (name) => {
    if (name === 'adminStatus') return status;
    if (name === 'startJob') return { jobId: 'check-test' };
    if (name === 'jobStatus') return { id: 'check-test', type: 'check', state: 'done', steps: [{ at: new Date().toISOString(), msg: 'Checked' }], summary: { text: '0 cases opened.' } };
    if (name === 'previewGate') return { result: 'pass', findings: [], review: [], text: 'PASS' };
    if (name === 'saveOrganisation') return status.organisation;
    return {};
  };
}

test('admin page: a set-up site renders every tab, and every button works', async (t) => {
  const { text, seen } = await clickEverything('admin', adminInvoke(fixture('admin-status')));
  t.diagnostic(`clicked ${seen.length}: ${seen.join(' | ')}`);
  assert.ok(seen.length >= 5, `expected to click at least 5 buttons, clicked ${seen.length}`);
  for (const s of ['Exploited CVEs', 'Branch Router 3.1', 'Organisation', 'Release gate', 'CISA']) {
    assert.ok(text.includes(s), `admin text should include "${s}"`);
  }
});

test('admin page: a new site shows setup first', async () => {
  const fresh = { setupDone: false, demoLoaded: false, projects: null, assets: null, fieldsFound: false, organisation: null, since: '2026-09-11', firmware: [], products: [], lastRuns: [], index: { count: 1896, origin: 'bundled snapshot' }, memberStates: [], attribution: [], lastJob: null };
  const { text } = await clickEverything('admin', adminInvoke(fresh));
  assert.ok(/set up/i.test(text), 'a new site is asked to set up');
});

test('case panel and overview: a final report that waits for the fix says so in one sentence, and where to record the fix', async (t) => {
  const { text, seen } = await clickEverything('panel', panelInvoke(fixture('panel-waiting')));
  t.diagnostic(`clicked ${seen.length}`);
  assert.ok(text.includes('Waiting for a corrective or mitigating measure to become available. Record it on the Fix tab, or release the fixed version in Jira.'), 'the waiting final report says what it waits for and where to record it');
  assert.ok(text.includes('Submitted') && text.includes('DEMO-EW-0001'), 'the early warning shows as submitted');
  const ov = fixture('overview-waiting');
  const invoke = async (name) => (name === 'overview' ? ov : { jobId: 'check-test' });
  const o = textOf((await render('overview', invoke, { extension: { project: { key: 'CRA' } } })).r.toJSON());
  assert.ok(ov.timeline.some((l) => l.marks.some((m) => m.key === 'final' && !m.at)) && o.includes('Deadlines'), 'the overview draws the waiting final report on the timeline');
});

/* ---------------------------------------------------------- CRA overview -- */

test('CRA overview: deadlines, cases and firmware in the service project', async () => {
  const ov = fixture('overview');
  const invoke = async (name) => (name === 'overview' ? ov : name === 'overviewCheckNow' ? { jobId: 'check-test' } : { id: 'check-test', state: 'done', steps: [], summary: { text: 'ok' } });
  const { text } = await clickEverything('overview', invoke, { extension: { project: { key: 'CRA' } } });
  for (const s of ['CRA-5', 'Vulnerability notification', 'Branch Router']) assert.ok(text.includes(s), `overview text should include "${s}"`);
  const elsewhere = await render('overview', invoke, { extension: { project: { key: 'OTHER' } } });
  assert.ok(/another project|CRA/.test(textOf(elsewhere.r.toJSON())), 'outside the service project the page points to CRA');
});

test('first-run tour: opens once per person, walks its steps, is remembered, and can be replayed', async () => {
  const calls = [];
  const seen = [];
  const invoke = async (name, payload) => {
    calls.push([name, payload]);
    if (name === 'tour') return { seen };
    if (name === 'tourSeen') return { seen: [payload.screen] };
    return fixture('panel-assess');
  };
  const press = async (r, name) => {
    const b = buttons(r).find((x) => label(x) === name);
    assert.ok(b, `a "${name}" button; buttons: ${buttons(r).map(label).join(' | ')}`);
    assert.deepEqual(await click(r, b), []);
  };
  const { r } = await render('panel', invoke);
  const shows = (s) => textOf(r.toJSON()).includes(s);
  assert.ok(shows('Where this case stands') && shows('1 of 4'), 'the tour opens on the first visit');
  await press(r, 'Next');
  await press(r, 'Next');
  assert.equal(r.root.findAll((x) => x.type === 'Tabs')[0].props.selected, 1, 'the step about the fix shows the Fix tab');
  await press(r, 'Next');
  await press(r, 'Done');
  assert.ok(!shows('4 of 4'), 'the tour closes');
  assert.deepEqual(calls.filter(([n]) => n === 'tourSeen').map(([, p]) => p), [{ screen: 'panel' }]);
  await press(r, 'Take the tour');
  assert.ok(shows('1 of 4'), 'it can be replayed');
  seen.push('panel');
  const again = await render('panel', invoke);
  assert.ok(!textOf(again.r.toJSON()).includes('1 of 4'), 'a person who has seen it is not shown it again');
});

test('the screens carry no demo wording', async () => {
  for (const [screen, invoke, ctx] of [
    ['admin', adminInvoke(fixture('admin-status'))],
    ['panel', panelInvoke(caseFixture)],
    ['overview', async () => fixture('overview'), { extension: { project: { key: 'CRA' } } }],
  ]) {
    const text = textOf((await render(screen, invoke, ctx)).r.toJSON());
    // Only text the app writes: the fixtures' own references (DEMO-EW-0001) and run names are data.
    assert.ok(!/\bdemo product|\bhackathon\b|\bsample\b/i.test(text), `${screen} has demo wording`);
  }
});

test('the Marketplace copy says so when the licence has ended; the shared copy shows nothing', async () => {
  const calls = async () => new Promise(() => {});
  const off = await render('overview', calls, { license: { active: false } });
  assert.match(textOf(off.r.toJSON()), /no active licence on this site/);
  const none = await render('overview', calls, {});
  assert.doesNotMatch(textOf(none.r.toJSON()), /licence/);
});
