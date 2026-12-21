#!/usr/bin/env node
// Puts the app's theme (submission/THEME.md) on every Mermaid diagram: the init line and the role colours.
//   node scripts/theme-diagrams.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
// Mermaid drops a themeVariables font that has a hyphen or a quote, so no ui-sans-serif or sans-serif here.
const font = 'Atlassian Sans, Segoe UI, Helvetica Neue, Helvetica, Arial';
const ink = '#292A2E', subtle = '#505258', line = '#DDDEE1', sunken = '#F8F8F8', blue = '#1868DB', blueSoft = '#E9F2FE', warm = '#E06C00', warmSoft = '#FFF5DB';
const vars = {
  fontFamily: font, background: '#FFFFFF', primaryColor: blueSoft, primaryBorderColor: blue, primaryTextColor: ink, textColor: ink,
  secondaryColor: sunken, tertiaryColor: '#FFFFFF', lineColor: subtle, edgeLabelBackground: '#FFFFFF', clusterBkg: sunken, clusterBorder: line, titleColor: subtle,
};
const seq = {
  actorBkg: blueSoft, actorBorder: blue, actorTextColor: ink, actorLineColor: line, signalColor: subtle, signalTextColor: ink,
  noteBkgColor: warmSoft, noteBorderColor: warm, noteTextColor: ink,
};
const init = (o) => `%%{init: ${JSON.stringify(o)}}%%`;
const ROLES = [
  [/classDef app .*/g, `classDef app fill:${blueSoft},stroke:${blue},color:${ink},rx:8px,ry:8px`],
  [/classDef person .*/g, `classDef person fill:${warmSoft},stroke:${warm},color:${ink},rx:8px,ry:8px`],
  [/classDef outside .*/g, `classDef outside fill:#FFFFFF,stroke:#7D818A,color:${ink},rx:8px,ry:8px,stroke-dasharray: 5 4`],
  [/classDef product .*/g, `classDef product fill:${sunken},stroke:#7D818A,color:${ink},rx:8px,ry:8px`],
  [/style (investigate|file) .*/g, `style $1 fill:${sunken},stroke:${line},color:${subtle}`],
  [/style (people|atl) .*/g, `style $1 fill:#FFFFFF,stroke:${line},color:${subtle}`],
  [/style forge .*/g, `style forge fill:#FFFFFF,stroke:${blue},color:${blue}`],
];
const theme = (src) => {
  const wrap = src.match(/"wrappingWidth": ?(\d+)/)?.[1];
  let s = src.replace(/^%%\{init.*\n/m, '');
  s = init(wrap ? { theme: 'base', flowchart: { wrappingWidth: Number(wrap) }, themeVariables: vars } : { theme: 'base', themeVariables: { ...vars, ...seq } }) + '\n' + s;
  for (const [from, to] of ROLES) s = s.replace(from, to);
  return s;
};

for (const f of ['README.md', 'USAGE-E2E.md', 'submission/DEVPOST.md', 'submission/ARCHITECTURE.md']) {
  const p = path.join(ROOT, f);
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/(```mermaid\n)([\s\S]*?)(?=```)/g, (_, open, body) => open + theme(body)));
}
for (const f of ['agent-drafts', 'architecture', 'user-flow']) {
  const p = path.join(ROOT, `submission/diagrams/${f}.mmd`);
  fs.writeFileSync(p, theme(fs.readFileSync(p, 'utf8')));
}
