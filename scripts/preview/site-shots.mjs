#!/usr/bin/env node
// Screenshots of Early Warning on the demo site itself, using the agent browser's session once that browser is signed
// in to the demo site (HUMAN-TODO 1). Read-only: it opens pages and never signs in, signs out or clicks anything
// that changes data (only the "CRA overview" link in the queue sidebar).
//
//   node scripts/preview/site-shots.mjs [case key]          default CRA-5; writes .dev/site-shots/*.png
//
// The profile is the newest ~/Library/Caches/ms-playwright-mcp/mcp-chrome-* (set CRA_DESK_BROWSER_PROFILE to choose).
// It runs on a temporary copy of that profile's session (cookies, local storage, preferences; never saved
// passwords), so the agent browser can stay open and its profile is not changed. The copy is deleted at the end.
// The site hostname comes from the context pack .env (CRA_DESK_ENV) and is never printed.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '../..');
const OUT = path.join(ROOT, '.dev/site-shots');
const APP_ID = '8b82e05d-d44b-4004-9b05-4ef5263cfb8c';
const ENV_ID = '4fc9ef7a-6d6f-4d19-b622-7b6b6d62b830'; // development
const caseKey = process.argv[2] || 'CRA-5';
const project = caseKey.split('-')[0];

function readEnv(file) {
  const out = {};
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
  return out;
}
const envFile = process.env.CRA_DESK_ENV || path.resolve(ROOT, '../../codegeist-context/.env');
const host = String(readEnv(envFile).FORGE_TEST_SITE || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
if (!host) { console.error('FORGE_TEST_SITE is not set in the env file.'); process.exit(1); }
const site = `https://${host}`;
const mask = (s) => String(s).split(host).join('<site>').replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '<email>');

const cache = path.join(os.homedir(), 'Library/Caches/ms-playwright-mcp');
const profile = process.env.CRA_DESK_BROWSER_PROFILE || (fs.existsSync(cache)
  ? fs.readdirSync(cache).filter((d) => d.startsWith('mcp-chrome-')).map((d) => path.join(cache, d)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0]
  : null);
if (!profile) { console.error('No agent browser profile found. Set CRA_DESK_BROWSER_PROFILE.'); process.exit(1); }

// A running Chrome locks its profile, and starting a second Chrome on it would hand the pages to that browser.
// So copy just the session into a temporary profile and work there.
const SESSION = ['Local State', 'Default/Cookies', 'Default/Cookies-journal', 'Default/Network/Cookies', 'Default/Network/Cookies-journal', 'Default/Preferences', 'Default/Local Storage'];
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'cra-site-shots-'));
const cleanup = () => fs.rmSync(work, { recursive: true, force: true });
let copied = 0;
for (const rel of SESSION) {
  const src = path.join(profile, rel);
  if (!fs.existsSync(src)) continue;
  fs.mkdirSync(path.dirname(path.join(work, rel)), { recursive: true });
  fs.cpSync(src, path.join(work, rel), { recursive: true });
  copied += 1;
}
if (!copied) { cleanup(); console.error('The agent browser profile has no session to copy. Set CRA_DESK_BROWSER_PROFILE.'); process.exit(1); }

fs.mkdirSync(OUT, { recursive: true });
let context;
try {
  context = await chromium.launchPersistentContext(work, { channel: 'chrome', headless: true, viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });
} catch (e) {
  cleanup();
  console.error(`Could not start Chrome: ${mask(e.message.split('\n')[0])}`);
  process.exit(1);
}

const page = context.pages()[0] || await context.newPage();
let failed = 0;
async function shot(name, url, waitText, before) {
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    // Signed out, the site sends the browser to a login page (sometimes after the first load). Signed in to an
    // account without access, it shows a no-access page. Stop at either and say which.
    const never = new Promise(() => {});
    const target = page.getByText(waitText, { exact: false }).first();
    const ready = (async () => { if (before) await before(); await target.waitFor({ timeout: 60000 }); return 'ready'; })();
    const login = page.waitForURL(/id\.atlassian\.com|\/login/, { timeout: 60000 }).then(() => 'login', () => never);
    const noAccess = page.getByText(/don.t have access|request access|need access to|log in with a different account/i).first()
      .waitFor({ timeout: 60000 }).then(() => 'no-access', () => never);
    const outcome = await Promise.race([ready, login, noAccess]);
    if (outcome !== 'ready') {
      ready.catch(() => {});
      throw new Error(outcome === 'login'
        ? `the agent browser is not signed in to the demo site (HUMAN-TODO 1); it was sent to ${mask(page.url().split('?')[0])}`
        : `the agent browser is signed in to an account without access to the demo site (HUMAN-TODO 1); page ${mask(page.url().split('?')[0])}`);
    }
    await target.scrollIntoViewIfNeeded();
    await page.waitForTimeout(2500);
    const file = path.join(OUT, `${name}.png`);
    await page.screenshot({ path: file });
    console.log(`✔ ${path.relative(ROOT, file)}  (${mask(page.url())})`);
  } catch (e) {
    failed += 1;
    console.log(`✘ ${name}: ${mask(e.message.split('\n')[0])}`);
  }
}

try {
  await shot(`issue-${caseKey}`, `${site}/browse/${caseKey}`, 'CRA case');
  await shot('admin', `${site}/jira/settings/apps/get-started/${APP_ID}/${ENV_ID}`, 'Checks every newly exploited vulnerability');
  await shot('overview', `${site}/jira/servicedesk/projects/${project}/queues`, 'Due next', async () => {
    const link = page.getByRole('link', { name: 'CRA overview' }).first();
    await link.waitFor({ timeout: 45000 });
    await link.click();
  });
} finally {
  await context.close();
  cleanup();
}
process.exitCode = failed ? 1 : 0;
