#!/usr/bin/env node
// Render Early Warning's UI Kit screens in Node from answers the real backend gave on the development site
// (app/test/fixtures/ui, captured by scripts/capture-ui-fixtures.sh), and save the component tree each
// screen hands to the Atlassian host in .dev/ui/<shot>.json. shoot.mjs draws those trees with the
// Atlaskit components UI Kit is built on and screenshots them.
//
//   node scripts/preview/render.mjs                 every shot below
//   node scripts/preview/render.mjs panel-case-fix  one shot (or several)
//   node scripts/preview/render.mjs --buttons panel-assess   list what can be clicked in a shot
//
// The screens are bundled against the same test doubles of @forge/react and @forge/bridge the UI test
// uses (app/test/ui). A shot is a fixture plus steps: pick a tab, click a button or action by its label.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const APP = path.join(ROOT, 'app');
const OUT = path.join(ROOT, '.dev/ui');
const FIX = path.join(APP, 'test/fixtures/ui');
// Use the app's own React, renderer and esbuild, so the bundles and the renderer share one React.
const appRequire = createRequire(path.join(APP, 'package.json'));
const React = appRequire('react');
const TestRenderer = appRequire('react-test-renderer');
const { build } = appRequire('esbuild');
const { act } = TestRenderer;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const fixture = (name) => JSON.parse(fs.readFileSync(path.join(FIX, `${name}.json`), 'utf8'));
const has = (name) => fs.existsSync(path.join(FIX, `${name}.json`));

/* ------------------------------------------------------------- invokes -- */

function panelInvoke(getCase, { tour = false } = {}) {
  const drafts = { ew: fixture('panel-draft-ew'), notification: fixture('panel-draft-notification'), final: fixture('panel-draft-final') };
  return async (name, payload = {}) => {
    if (name === 'getCase') return getCase;
    if (name === 'getDraft') return drafts[payload.stage] || drafts.ew;
    if (name === 'tour') return { seen: tour ? [] : ['panel'] };
    return getCase;
  };
}

function adminInvoke(status) {
  return async (name) => {
    if (name === 'adminStatus') return status;
    if (name === 'startJob') return { jobId: 'preview' };
    if (name === 'jobStatus') return { id: 'preview', type: 'check', state: 'done', steps: [], summary: { text: 'Done.' } };
    if (name === 'previewGate') return { result: 'pass', findings: [], review: [], text: 'PASS' };
    if (name === 'saveOrganisation') return status.organisation;
    return {};
  };
}

function overviewInvoke(ov) {
  return async (name) => (name === 'overview' ? ov : name === 'overviewCheckNow' ? { jobId: 'preview' } : { id: 'preview', state: 'done', steps: [], summary: { text: 'Done.' } });
}

/* --------------------------------------------------------------- shots -- */

const SHOTS = {};
const shot = (name, screen, invoke, steps = [], productContext = {}) => { SHOTS[name] = { screen, invoke, steps, productContext }; };

const CASE_TABS = ['exposure', 'fix', 'notifications', 'evidence', 'history'];
if (has('panel-assess')) {
  CASE_TABS.forEach((t, i) => shot(`panel-assess-${t}`, 'panel', () => panelInvoke(fixture('panel-assess')), [{ tab: i }]));
}
CASE_TABS.forEach((t, i) => shot(`panel-case-${t}`, 'panel', () => panelInvoke(fixture('panel-case')), [{ tab: i }]));
shot('panel-case-fields', 'panel', () => panelInvoke(fixture('panel-case')), [{ tab: 2 }, { click: /^Prepare$/ }]);
shot('panel-case-field-edit', 'panel', () => panelInvoke(fixture('panel-case')), [{ tab: 2 }, { click: /^Prepare$/ }, { click: /^Edit$/ }]);
shot('panel-case-record', 'panel', () => panelInvoke(fixture('panel-case')), [{ tab: 2 }, { click: /^Record submission$/ }]);
shot('panel-case-awareness', 'panel', () => panelInvoke(fixture('panel-case')), [{ tab: 2 }, { click: /^Record awareness/ }]);
shot('panel-case-plan-fix', 'panel', () => panelInvoke(fixture('panel-case')), [{ tab: 1 }, { click: /^Plan the fix/ }]);
if (has('panel-waiting')) {
  CASE_TABS.forEach((t, i) => shot(`panel-waiting-${t}`, 'panel', () => panelInvoke(fixture('panel-waiting')), [{ tab: i }]));
}
if (has('panel-affected')) shot('panel-affected', 'panel', () => panelInvoke(fixture('panel-affected')));
shot('panel-tour', 'panel', () => panelInvoke(fixture('panel-assess'), { tour: true }));
shot('panel-report', 'panel', () => panelInvoke(fixture('panel-report')));
shot('panel-closed', 'panel', () => panelInvoke(fixture('panel-closed')));
shot('panel-none', 'panel', () => panelInvoke({ mode: 'none', message: 'Early Warning has nothing on this work item.' }));
['overview', 'product-line', 'organisation', 'release-gate', 'data'].forEach((t, i) => shot(`admin-${t}`, 'admin', () => adminInvoke(fixture('admin-status')), [{ tab: i }]));
shot('admin-add-firmware', 'admin', () => adminInvoke(fixture('admin-status')), [{ tab: 1 }, { click: /^Add firmware/ }]);
shot('overview-cra', 'overview', () => overviewInvoke(fixture('overview')), [], { extension: { project: { key: 'CRA' } } });
if (has('overview-waiting')) shot('overview-waiting', 'overview', () => overviewInvoke(fixture('overview-waiting')), [], { extension: { project: { key: 'CRA' } } });

/* ------------------------------------------------------------- render -- */

const cache = path.join(APP, 'node_modules/.cache/cra-ui-preview');
fs.mkdirSync(cache, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });
const bundles = {};
async function bundle(screen) {
  if (bundles[screen]) return bundles[screen];
  const outfile = path.join(cache, `${screen}.mjs`);
  await build({
    entryPoints: [path.join(APP, `src/frontend/${screen}.jsx`)],
    bundle: true, format: 'esm', platform: 'node', outfile, external: ['react'], jsx: 'transform', logLevel: 'silent',
    alias: { '@forge/react': path.join(APP, 'test/ui/forge-react-mock.jsx'), '@forge/bridge': path.join(APP, 'test/ui/forge-bridge-mock.js') },
  });
  bundles[screen] = pathToFileURL(outfile).href;
  return bundles[screen];
}

const settle = async () => { for (let i = 0; i < 8; i += 1) await act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };

function elText(x) {
  if (x === null || x === undefined || typeof x === 'boolean') return '';
  if (typeof x === 'string' || typeof x === 'number') return String(x);
  if (Array.isArray(x)) return x.map(elText).join('');
  return x.props ? elText(x.props.children) : '';
}
const CLICKABLE = new Set(['Button', 'LoadingButton', 'SectionMessageAction', 'Link', 'Pressable']);
const clickables = (r) => r.root.findAll((n) => CLICKABLE.has(n.type) && typeof n.props.onClick === 'function');

let run = 0;
async function renderShot(name, s, { listButtons = false } = {}) {
  const problems = [];
  const original = console.error;
  console.error = (...args) => problems.push(args.map(String).join(' ').slice(0, 300));
  try {
    globalThis.__forge = { invoke: s.invoke(), productContext: s.productContext, listeners: [] };
    run += 1;
    await import(`${await bundle(s.screen)}?run=${run}`);
    let r;
    await act(async () => { r = TestRenderer.create(globalThis.__forge.rendered); });
    await settle();
    for (const step of s.steps) {
      if (step.tab !== undefined) {
        const tabs = r.root.findAll((n) => n.type === 'Tabs');
        if (!tabs.length) throw new Error(`${name}: no tabs`);
        await act(async () => { tabs[0].props.onChange(step.tab); });
      } else if (step.click) {
        const target = clickables(r).find((b) => step.click.test(elText(b.props.children)));
        if (!target) throw new Error(`${name}: nothing to click matches ${step.click}; can click: ${clickables(r).map((b) => elText(b.props.children)).join(' | ')}`);
        await act(async () => { await target.props.onClick(); });
      }
      await settle();
    }
    if (listButtons) console.log(`${name}: ${clickables(r).map((b) => `"${elText(b.props.children)}"`).join(', ')}`);
    const tree = JSON.parse(JSON.stringify(r.toJSON(), (k, v) => {
      if (typeof v === 'function') return undefined;
      if (React.isValidElement(v) || (Array.isArray(v) && v.some((x) => React.isValidElement(x)))) return undefined; // drawn from the prop-* children
      return v;
    }));
    fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify({ screen: s.screen, tree, timeline: (globalThis.__forge.emitted || {})['cra-timeline-data'] || null }, null, 1));
    return problems;
  } finally {
    console.error = original;
  }
}

const args = process.argv.slice(2);
const listButtons = args.includes('--buttons');
const names = args.filter((a) => !a.startsWith('--'));
const todo = names.length ? names : Object.keys(SHOTS);
let failed = 0;
for (const name of todo) {
  const s = SHOTS[name];
  if (!s) { console.log(`✘ ${name}: no such shot. Shots: ${Object.keys(SHOTS).join(', ')}`); failed += 1; continue; }
  try {
    const problems = await renderShot(name, s, { listButtons });
    console.log(`${problems.length ? '✘' : '✔'} .dev/ui/${name}.json${problems.length ? `  ${problems.slice(0, 2).join(' | ')}` : ''}`);
    if (problems.length) failed += 1;
  } catch (e) {
    console.log(`✘ ${name}: ${e.message}`);
    failed += 1;
  }
}
process.exitCode = failed ? 1 : 0;
