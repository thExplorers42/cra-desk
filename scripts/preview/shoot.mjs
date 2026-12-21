#!/usr/bin/env node
// Screenshots of Early Warning's screens, drawn with Atlaskit (host.jsx) from the trees render.mjs saved in
// .dev/ui/. Uses the installed Google Chrome, headless. Writes .dev/shots/<shot>.png.
//
//   npm --prefix scripts/preview install            once
//   node scripts/preview/render.mjs                 render the trees
//   node scripts/preview/shoot.mjs                  screenshot every tree
//   node scripts/preview/shoot.mjs panel-case-fix admin-overview:1000x700   some, optionally at WIDTHxHEIGHT
//
// The frame around each screen is drawn roughly as the site draws it: the case panel in the main column
// of the work item view, the admin page under Jira settings, the overview as a service project page.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '../..');
const UI = path.join(ROOT, '.dev/ui');
const SHOTS = path.join(ROOT, '.dev/shots');
fs.mkdirSync(SHOTS, { recursive: true });

const WIDTH = { panel: 644, admin: 1040, overview: 1100 };
const TITLE = { admin: 'Early Warning', overview: 'CRA overview' };
const icon = '<span style="display:inline-block;width:16px;height:16px;border-radius:3px;background:var(--ds-background-brand-bold);vertical-align:-3px;margin-right:8px"></span>';
const FRAME = {
  panel: (w) => `<div style="width:${w}px"><div style="font:var(--ds-font-heading-small);padding:8px 0;border-bottom:1px solid var(--ds-border);margin-bottom:12px">${icon}CRA case</div><div id="root"></div></div>`,
  admin: (w) => `<div style="width:${w}px"><div style="font:var(--ds-font-heading-large);margin:0 0 20px">${TITLE.admin}</div><div id="root"></div></div>`,
  overview: (w) => `<div style="width:${w}px"><div style="font:var(--ds-font-heading-large);margin:0 0 20px">${TITLE.overview}</div><div id="root"></div></div>`,
};

const bundle = path.join(HERE, '.bundle.js');
execFileSync(path.join(HERE, 'node_modules/.bin/esbuild'), [path.join(HERE, 'host.jsx'), '--bundle', '--format=iife', '--platform=browser',
  `--outfile=${bundle}`, '--define:process.env.NODE_ENV="production"', '--log-level=error', '--jsx=automatic', '--loader:.js=jsx'], { cwd: HERE, stdio: 'inherit' });
const css = bundle.replace(/\.js$/, '.css');

let args = process.argv.slice(2);
if (!args.length) args = fs.readdirSync(UI).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, '')).sort();

const hasModal = (n) => Boolean(n && typeof n === 'object' && (n.type === 'Modal' || (Array.isArray(n) ? n : n.children || []).some(hasModal)));

const browser = await chromium.launch({ channel: 'chrome', headless: true });
let failed = 0;
try {
  for (const arg of args) {
    const [name, size] = arg.split(':');
    const { screen, tree, timeline } = JSON.parse(fs.readFileSync(path.join(UI, `${name}.json`), 'utf8'));
    const modal = hasModal(tree);
    const w = WIDTH[screen] || 800;
    const [vw, vh] = size ? size.split('x').map(Number) : modal ? [1280, 1000] : [w + 48, 900];
    const page = await browser.newPage({ viewport: { width: vw, height: vh || 900 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
    // The timeline Frame is the app's own page (app/static/timeline); a stand-in bridge hands it the data the screen sent.
    await page.route('http://preview.test/**', (route) => {
      const { pathname } = new URL(route.request().url());
      if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: html });
      const file = path.join(ROOT, 'app/static', pathname);
      return fs.existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404 });
    });
    await page.addInitScript((data) => {
      window.__bridge = { callBridge: async (cmd, d) => {
        if (cmd === 'on' && d.event.endsWith('cra-timeline-data') && data) setTimeout(() => d.callback(data), 50);
        return { unsubscribe() {} };
      } };
    }, timeline);
    const html = (`<!doctype html><html lang="en" data-color-mode="light" data-theme="light:light spacing:spacing typography:typography shape:shape"><head><meta charset="utf-8"></head><body><div style="padding:24px">${(FRAME[screen] || ((x) => `<div id="root" style="width:${x}px"></div>`))(w)}</div></body></html>`);
    await page.goto('http://preview.test/');
    await page.evaluate((d) => { window.__DOC__ = d; }, tree);
    if (fs.existsSync(css)) await page.addStyleTag({ path: css });
    await page.addScriptTag({ path: bundle });
    await page.waitForTimeout(modal ? 1200 : 700);
    const unmapped = await page.evaluate(() => [...document.querySelectorAll('[title^="unmapped"]')].map((e) => e.title));
    const file = path.join(SHOTS, `${name}.png`);
    await page.screenshot({ path: file, fullPage: !modal && !size });
    if (errors.length || unmapped.length) failed += 1;
    console.log(`${errors.length || unmapped.length ? '✘' : '✔'} ${path.relative(ROOT, file)}${unmapped.length ? ` unmapped: ${[...new Set(unmapped)].join(', ')}` : ''}${errors.length ? ` errors: ${errors.slice(0, 3).join(' | ')}` : ''}`);
    await page.close();
  }
} finally {
  await browser.close();
}
process.exitCode = failed ? 1 : 0;
