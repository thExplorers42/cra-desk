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
// Colours, font and corners come from submission/THEME.md.
const FONT = "font-family:'Atlassian Sans',ui-sans-serif,-apple-system,'Segoe UI',sans-serif";
const INK = '#292A2E', SUBTLE = '#505258', SUBTLEST = '#6B6E76', LINE = '#DDDEE1', SUNKEN = '#F8F8F8', BLUE = '#1868DB', BLUE_SOFT = '#E9F2FE', RED = '#C9372C';
const shield = (size) => fs.readFileSync(path.join(ROOT, 'app/static/icons/cra-desk.svg'), 'utf8')
  .replace('width="24" height="24"', `width="${size}" height="${size}" style="flex:none"`).replace('#0C66E4', BLUE);

const page = (title, sub, body, foot = '') => `<body style="margin:0;width:1400px;background:#fff;${FONT};color:${INK}">
<div style="padding:34px 30px 30px"><div style="display:flex;align-items:center;gap:10px;font-weight:653;font-size:24px;color:${BLUE}">${shield(34)}Early Warning</div>
<div style="font-weight:653;font-size:46px;letter-spacing:-.6px;margin:14px 0 12px">${title}</div>
<div style="font-size:26px;line-height:34px;color:${SUBTLE};margin-bottom:28px">${sub}</div>${body}${foot ? `<div style="font-size:20px;color:${SUBTLEST};margin-top:20px">${foot}</div>` : ''}</div></body>`;
const card = (f, style = '') => `<img src="${img(f)}" style="display:block;width:100%;box-sizing:border-box;border:1px solid ${LINE};border-radius:12px;${style}">`;

const transcript = fs.readFileSync(path.join(ROOT, 'submission/proof/mcp-release-gate-transcript-2026-12-21.txt'), 'utf8');

// The commands and answers of the transcript, unchanged; only colours are added.
const run = transcript.slice(transcript.indexOf('$ MCP='), transcript.indexOf('\n# forge logs')).trim();
const term = (size) => `<div style="background:${SUNKEN};border:1px solid ${LINE};border-radius:12px;padding:16px 26px 30px"><div style="color:${SUBTLEST};font-size:18px;margin-bottom:16px">MCP client → mcp.atlassian.com/forge (Early Warning, production)</div>
<pre style="margin:0;white-space:pre-wrap;word-break:break-all;font:${size}px/1.42 Menlo,monospace;color:${INK}">${esc(run)
    .replace(/^\$/gm, `<span style="color:${SUBTLEST}">$$</span>`)
    .replace(/^(\s+)("\w+")(?=:)/gm, `$1<span style="color:${BLUE}">$2</span>`)
    .replace('"pass"', '<b style="color:#4C6B1F">"pass"</b>').replace('"fail"', '<b style="color:#AE2E24">"fail"</b>')}</pre></div>`;

const shot = (f, style) => `<img src="${img(f)}" style="position:absolute;border:2px solid ${LINE};border-radius:16px;${style}">`;
const thumb = () => `<body style="margin:0"><div style="position:relative;overflow:hidden;width:1500px;height:1000px;${FONT};background:#fff;color:${INK}">
<div style="position:absolute;left:760px;top:0;width:740px;height:1000px;background:${BLUE_SOFT}"></div>
<div style="position:absolute;left:84px;top:84px;display:flex;align-items:center;gap:20px;font-weight:653;font-size:60px;letter-spacing:-1px;color:${BLUE}">${shield(84)}Early Warning</div>
<div style="position:absolute;left:84px;top:300px;font-weight:653;font-size:88px;line-height:100px;letter-spacing:-2.5px">Hacked routers.<br><span style="color:${RED}">24 hours</span> to<br>warn the EU.</div>
<div style="position:absolute;left:84px;top:850px;font-size:32px;line-height:42px;color:${SUBTLE}">EU Cyber Resilience Act cases<br>in Jira Service Management</div>
${shot('01-exposure-cra5.png', 'left:830px;top:84px;width:900px')}${shot('08-deadline-clock.png', 'left:830px;top:560px;width:900px')}
</div></body>`;

// Full-screen cards for the film, 1920×1080.
const film = (inner) => `<body style="margin:0"><div style="width:1920px;height:1080px;box-sizing:border-box;padding:0 200px;display:flex;flex-direction:column;justify-content:center;background:#fff;color:${INK};${FONT}">${inner}</div></body>`;
const lockup = `<div style="display:flex;align-items:center;gap:32px;font-weight:653;font-size:132px;line-height:150px;letter-spacing:-3px">${shield(150)}Early Warning</div>`;

// Marketplace images at Atlassian's sizes: logo 144×144, banner 1120×548, highlights 1840×900 with 580×330 crops.
const box = (w, h, inner, bg = '#fff') => `<body style="margin:0"><div style="position:relative;overflow:hidden;width:${w}px;height:${h}px;background:${bg};color:${INK};${FONT}">${inner}</div></body>`;
const highlight = (title, sub, f, style) => box(1840, 900, `<div style="position:absolute;left:760px;top:0;width:1080px;height:900px;background:${BLUE_SOFT}"></div>
<div style="position:absolute;left:80px;top:80px;display:flex;align-items:center;gap:14px;font-weight:653;font-size:36px;color:${BLUE}">${shield(52)}Early Warning</div>
<div style="position:absolute;left:80px;top:290px;width:600px"><div style="font-weight:653;font-size:62px;line-height:70px;letter-spacing:-1.5px">${title}</div><div style="margin-top:28px;font-size:30px;line-height:42px;color:${SUBTLE}">${sub}</div></div>${shot(f, style)}`);
const crop = (f, style) => box(580, 330, shot(f, `border:0;border-radius:0;${style}`));

const SHOTS = {
  '../marketplace/logo-144': () => [144, box(144, 144, `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center">${shield(136)}</div>`)],
  '../marketplace/banner-1120x548': () => [1120, box(1120, 548, `<div style="position:absolute;left:72px;top:64px;display:flex;align-items:center;gap:18px;font-weight:653;font-size:46px;letter-spacing:-.8px;color:${BLUE}">${shield(64)}Early Warning</div>
<div style="position:absolute;left:72px;top:196px;font-weight:653;font-size:62px;line-height:72px;letter-spacing:-1.6px">Which firmware is hit?<br><span style="color:${RED}">24 hours</span> to warn the EU.</div>
<div style="position:absolute;left:72px;top:372px;font-size:28px;line-height:38px;color:${SUBTLE}">Cyber Resilience Act vulnerability desk<br>for Jira Service Management</div>
<div style="position:absolute;left:72px;top:478px;font-size:22px;color:${SUBTLEST}">by thexplorers42</div>`, BLUE_SOFT)],
  '../marketplace/highlight-1-exposure': () => [1840, highlight('Four shipped versions hit. Two already fixed.', 'Every firmware’s SBOM is checked against newly exploited vulnerabilities each night.', '01-exposure-cra5.png', 'left:820px;top:60px;width:960px')],
  '../marketplace/highlight-2-clocks': () => [1840, highlight('The clocks start when a person says so', '24 hours, 72 hours, then a final report that waits for the fix.', '08-deadline-clock.png', 'left:820px;top:134px;width:960px')],
  '../marketplace/highlight-3-report': () => [1840, highlight('A report that is already drafted', 'Every field shows where its text came from. You edit it, submit it and record the reference.', '09-report-fields.png', 'left:820px;top:122px;width:960px')],
  '../marketplace/highlight-1-exposure-cropped': () => [580, crop('01-exposure-cra5.png', 'left:0;top:-34px;width:580px')],
  '../marketplace/highlight-2-clocks-cropped': () => [580, crop('08-deadline-clock.png', 'left:0;top:-66px;width:580px')],
  '../marketplace/highlight-3-report-cropped': () => [580, crop('09-report-fields.png', 'left:0;top:0;width:580px')],
  'gallery-1-answer-first': () => [1400, page('The case opens with the answer', 'CVE-2026-52910: four shipped firmware versions are affected, two already contain the fix. Early Warning suggests each decision and a person confirms it.', card('01-exposure-cra5.png'))],
  'gallery-2-noise-removed': () => [1400, page('The noise, removed', 'CVE-2026-53266 matches by version, but its code is ebtables, and no ebtables module is in any SBOM. Early Warning suggests “not affected” and names the kernel option to confirm.', card('02-exposure-noise-cra1.png'))],
  'gallery-3-clocks': () => [1400, page('The clocks start when a person says so', 'After a person records awareness: early warning within 24 h, notification within 72 h, and a final report that waits for the fix (Art 14(2)).', card('08-deadline-clock.png'))],
  'gallery-4-rovo-agent': () => [1400, page('A Rovo agent that drafts, then waits', 'The Early Warning analyst explains the case version by version with its sources. Asked to save its drafts, it waits for Rovo’s own review card.', `<div style="display:flex;gap:30px;align-items:flex-start"><div style="flex:1">${card('03-rovo-answer.png')}</div><div style="flex:1">${card('04-rovo-confirm.png')}</div></div>`)],
  'gallery-5-mcp-release-gate': () => [1400, page('A release gate for build agents, over MCP', 'A real MCP client sends Branch Router 3.1’s 17 KB SBOM: PASS. Branch Router 3.0: FAIL on three exploited kernel CVEs, each with the version that fixes it.', term(23), 'Real run on the production installation, 21 Dec 2026, 13:58 UTC. Transcript typeset unchanged.')],
  '../gallery/07-mcp-release-gate': () => [1400, `<body style="margin:0;${FONT}">${term(20)}</body>`],
  'gallery-6-overview': () => [1400, page('Every deadline in one place', 'What is due next, what is waiting, and every open case.', card('06-overview.png'))],
  'gallery-7-customer-reply': () => [1400, page('The customer gets an answer', 'Drafted from the decisions and the fix recorded on the case. A person checks it, edits it and sends it.', card('10-customer-reply.png'))],
  'devpost-thumbnail-1500x1000': () => [1500, thumb()],
  '../shoot-props/card-title': () => [1920, film(`${lockup}<div style="margin-top:36px;font-size:52px;line-height:68px;color:${SUBTLE}">Hacked routers. <span style="color:${RED}">24 hours</span> to warn the EU.</div>`)],
  '../shoot-props/card-end': () => [1920, film(`${lockup}<div style="margin-top:36px;font-size:52px;line-height:68px;color:${SUBTLE}">for Jira Service Management</div><div style="margin-top:80px;padding-top:36px;border-top:2px solid ${LINE};font-size:38px;color:${BLUE}">github.com/thexplorers42/cra-desk</div>`)],
};

const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(SHOTS)) {
  const [w, html] = SHOTS[name]();
  const p = await browser.newPage({ viewport: { width: w, height: 400 } });
  await p.setContent(`<!doctype html><meta charset="utf-8">${html}`, { waitUntil: 'load' });
  await p.locator(/thumbnail|card-|marketplace/.test(name) ? 'body > div' : 'body').screenshot({ path: path.join(OUT, `${name}.png`) });
  await p.close();
  console.log(name);
}
await browser.close();
