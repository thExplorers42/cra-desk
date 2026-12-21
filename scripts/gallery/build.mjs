#!/usr/bin/env node
// Builds the Devpost gallery images and thumbnails in submission/devpost/ from the cropped product shots in
// submission/gallery/ and the MCP transcript in submission/proof/. Uses the installed Google Chrome, headless.
//   npm --prefix scripts/preview install   once (playwright-core)
//   node scripts/gallery/build.mjs [name…]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const { chromium } = createRequire(path.join(ROOT, 'scripts/preview/package.json'))('playwright-core');
const OUT = path.join(ROOT, 'submission/devpost');
const img = (f) => `data:image/png;base64,${fs.readFileSync(path.join(ROOT, 'submission/gallery', f)).toString('base64')}`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const FONT = "font-family:Inter,-apple-system,'SF Pro Text',sans-serif";

const page = (title, sub, body, foot = '') => `<body style="margin:0;width:1400px;background:#fff;${FONT};color:#172B4D"><div style="height:10px;background:#0C66E4"></div>
<div style="padding:34px 30px 30px"><div style="font-weight:700;font-size:22px;letter-spacing:2px;color:#0C66E4">EARLY WARNING</div>
<div style="font-weight:750;font-size:46px;letter-spacing:-1px;margin:10px 0 12px">${title}</div>
<div style="font-size:26px;line-height:34px;color:#44546F;margin-bottom:28px">${sub}</div>${body}${foot ? `<div style="font-size:20px;color:#626F86;margin-top:20px">${foot}</div>` : ''}</div></body>`;
const card = (f, style = '') => `<img src="${img(f)}" style="display:block;width:100%;box-sizing:border-box;border:1px solid #DCDFE4;border-radius:10px;box-shadow:0 1px 3px rgba(9,30,66,.12);${style}">`;

const transcript = fs.readFileSync(path.join(ROOT, 'submission/proof/mcp-release-gate-transcript-2026-12-21.txt'), 'utf8');

// The commands and answers of the transcript, unchanged; only colours are added.
const run = transcript.slice(transcript.indexOf('$ MCP='), transcript.indexOf('\n# forge logs')).trim();
const term = (size) => `<div style="background:#161A1D;border-radius:12px;padding:16px 26px 30px;box-shadow:0 1px 3px rgba(9,30,66,.3)"><div style="position:relative;text-align:center;color:#8C9BAB;font-size:18px;margin-bottom:16px">${['#F87168', '#F5CD47', '#4BCE97'].map((c, i) => `<i style="position:absolute;left:${-4 + i * 22}px;top:4px;width:14px;height:14px;border-radius:50%;background:${c}"></i>`).join('')}MCP client → mcp.atlassian.com/forge (Early Warning, production)</div>
<pre style="margin:0;white-space:pre-wrap;word-break:break-all;font:${size}px/1.42 Menlo,monospace;color:#DEE4EA">${esc(run)
    .replace(/^\$/gm, '<span style="color:#8C9BAB">$$</span>')
    .replace(/^(\s+)("\w+")(?=:)/gm, '$1<span style="color:#85B8FF">$2</span>')
    .replace('"pass"', '<b style="color:#4BCE97">"pass"</b>').replace('"fail"', '<b style="color:#F87168">"fail"</b>')}</pre></div>`;

const thumb = (w, h, k) => `<body style="margin:0"><div style="position:relative;overflow:hidden;width:${w}px;height:${h}px;${FONT};background:linear-gradient(115deg,#fff 35%,#DCE7F7);color:#172B4D"><div style="position:absolute;left:0;top:0;width:1500px;height:1000px;transform-origin:0 0;transform:scale(${k})">
<div style="position:absolute;left:92px;top:78px;padding:12px 26px;border:2px solid #CCE0FF;border-radius:40px;background:#E9F2FF;color:#0055CC;font-weight:650;font-size:26px;letter-spacing:2.5px">EU CYBER RESILIENCE ACT</div>
<div style="position:absolute;left:86px;top:160px;font-weight:800;font-size:138px;line-height:136px;letter-spacing:-6px">Early<br><span style="color:#0C66E4">Warning</span></div>
<div style="position:absolute;left:92px;top:500px;font-weight:750;font-size:74px;line-height:86px;letter-spacing:-3px">Hacked routers.<br><span style="color:#C9372C">24 hours</span> to<br>warn the EU.</div>
<div style="position:absolute;left:94px;top:${h / k > 900 ? 880 : 790}px;font-size:29px;color:#44546F">A Forge app for Jira Service Management</div>
<img src="${img('01-exposure-cra5.png')}" style="position:absolute;left:800px;top:60px;width:760px;border-radius:14px;box-shadow:0 14px 44px rgba(9,30,66,.25);transform:rotate(4deg)">
<img src="${img('08-deadline-clock.png')}" style="position:absolute;left:690px;top:${h / k > 900 ? 520 : 440}px;width:740px;border-radius:14px;box-shadow:0 14px 44px rgba(9,30,66,.3);transform:rotate(-3deg)">
</div></div></body>`;

const SHOTS = {
  'gallery-1-answer-first': [1400, page('The case opens with the answer', 'CVE-2026-52910: four shipped firmware versions are affected, two already contain the fix. Early Warning suggests each decision and a person confirms it.', card('01-exposure-cra5.png'))],
  'gallery-2-noise-removed': [1400, page('The noise, removed', 'CVE-2026-53266 matches by version, but its code is ebtables, and no ebtables module is in any SBOM. Early Warning suggests “not affected” and names the kernel option to confirm.', card('02-exposure-noise-cra1.png'))],
  'gallery-3-clocks': [1400, page('The clocks start when a person says so', 'After a person records awareness: early warning within 24 h, notification within 72 h, and a final report that waits for the fix (Art 14(2)).', card('08-deadline-clock.png'))],
  'gallery-4-rovo-agent': [1400, page('A Rovo agent that drafts, then waits', 'The Early Warning analyst explains the case version by version with its sources. Asked to save its drafts, it waits for Rovo’s own review card.', `<div style="display:flex;gap:30px;align-items:flex-start"><div style="flex:1">${card('03-rovo-answer.png')}</div><div style="flex:1">${card('04-rovo-confirm.png')}</div></div>`)],
  'gallery-5-mcp-release-gate': [1400, page('A release gate for build agents, over MCP', 'A real MCP client sends Branch Router 3.1’s 17 KB SBOM: PASS. Branch Router 3.0: FAIL on three exploited kernel CVEs, each with the version that fixes it.', term(23), 'Real run on the production installation, 21 Dec 2026, 13:58 UTC. Transcript typeset unchanged.')],
  '../gallery/07-mcp-release-gate': [1400, `<body style="margin:0;${FONT}">${term(20)}</body>`],
  'gallery-6-overview': [1400, page('Every deadline in one place', 'What is due next, what is waiting, and every exposure case against the firmware it touches.', card('06-overview.png'))],
  'devpost-thumbnail-1500x1000': [1500, thumb(1500, 1000, 1)],
};

const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(SHOTS)) {
  const [w, html] = SHOTS[name];
  const p = await browser.newPage({ viewport: { width: w, height: 400 } });
  await p.setContent(`<!doctype html><meta charset="utf-8">${html}`, { waitUntil: 'load' });
  await p.locator(name.includes('thumbnail') ? 'body > div' : 'body').screenshot({ path: path.join(OUT, `${name}.png`) });
  await p.close();
  console.log(name);
}
await browser.close();
