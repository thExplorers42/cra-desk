// The deadline timeline: one lane per notification, from the recorded awareness to the last deadline, to scale.
// The Early Warning screen that holds the frame sends the lanes; a click on a deadline goes back to it.
import { events } from '@forge/bridge';

const root = document.getElementById('root');
let state = null;

const el = (tag, cls, parent, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
};
const when = (iso, timeZone) => new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso));

// Each lane is as tall as its lowest label, and the screen that holds the frame follows.
function drawLane(lane, { timeZone, now }) {
  const box = el('div', 'lane', root);
  box.setAttribute('role', 'listitem');
  const head = el('div', 'lane-head', box);
  el('span', 'lane-title', head, lane.title);
  if (lane.showCase) el('span', 'lane-sub', head, lane.caseKey);
  const track = el('div', 'track', box);
  const width = track.clientWidth;
  const t0 = Date.parse(lane.start);
  const dated = lane.marks.filter((m) => m.at);
  const waiting = lane.marks.filter((m) => !m.at);
  const end = Math.max(now, ...dated.map((m) => Date.parse(m.at)));
  // Dated stages are to scale. A stage whose clock has not started sits past a dashed gap, at the end.
  const scaled = waiting.length ? 0.7 : 0.88;
  const x = (t) => Math.max(0, Math.min(1, (t - t0) / Math.max(1, end - t0))) * scaled * width;
  const elapsed = el('div', 'elapsed', track);
  elapsed.style.width = `${x(now)}px`;
  if (waiting.length) el('div', 'gap', track).style.left = `${scaled * width}px`;

  const next = dated.filter((m) => m.state === 'open').sort((a, b) => a.at.localeCompare(b.at))[0];
  const points = [
    { state: 'start', label: 'Aware', text: when(lane.start, timeZone), px: 0 },
    ...dated.map((m) => ({ ...m, text: m.state === 'done' ? 'Submitted' : m.left || when(m.at, timeZone), due: m.state === 'done' || !m.left ? '' : when(m.at, timeZone), title: `${m.label}: due ${when(m.at, timeZone)}`, px: x(Date.parse(m.at)), next: m === next })),
    ...waiting.map((m, i) => ({ ...m, text: /measure/.test(m.waitingFor || '') ? 'After the fix' : 'After the notification', title: `${m.label}: waiting for ${m.waitingFor || 'the previous stage'}`, px: width * (0.88 + 0.06 * i) })),
  ];
  // Labels keep their point's place; one that would touch its neighbour goes to the second row.
  const rowEnd = [-Infinity, -Infinity];
  for (const p of points) {
    const dot = el('div', `dot ${p.state}`, track);
    dot.style.left = `${p.px}px`;
    const label = el(p.key ? 'button' : 'div', `label ${p.state}${p.next ? ' next' : ''}`, track);
    el('b', '', label, p.label);
    el('i', '', label, p.text);
    if (p.due) el('i', 'due', label, p.due);
    if (p.title) label.title = p.title;
    if (p.key) label.addEventListener('click', () => events.emit('cra-timeline-open', { caseKey: lane.caseKey, notificationId: lane.notificationId, stage: p.key }));
    const w = label.offsetWidth;
    const left = Math.max(-8, Math.min(p.px - 12, width + 8 - w));
    const row = left > rowEnd[0] ? 0 : 1;
    label.style.left = `${left}px`;
    if (row) {
      label.style.top = '61px';
      const stem = el('div', 'stem', track);
      stem.style.left = `${p.px}px`;
      stem.style.height = '52px';
      track.insertBefore(stem, track.firstChild);
      if (next !== p) label.classList.add('second');
    }
    rowEnd[row] = left + w + 4;
  }
  const line = el('div', `now${x(now) < 14 ? ' first' : ''}`, track);
  line.style.left = `${x(now)}px`;
  el('span', '', line, 'Now');
  box.style.height = `${Math.ceil(Math.max(...[...track.querySelectorAll('.label')].map((l) => l.getBoundingClientRect().bottom)) - box.getBoundingClientRect().top) + 8}px`;
}

function draw() {
  if (!state) return;
  document.documentElement.dataset.mode = state.mode === 'dark' ? 'dark' : 'light';
  root.replaceChildren();
  for (const lane of state.lanes) drawLane(lane, { timeZone: state.timeZone, now: Date.parse(state.now) });
  events.emit('cra-timeline-height', root.offsetHeight);
}

let width = 0;
new ResizeObserver(() => {
  if (root.clientWidth === width) return;
  width = root.clientWidth;
  draw();
}).observe(root);

events.on('cra-timeline-data', (data) => {
  state = data;
  draw();
});
events.emit('cra-timeline-ready');
