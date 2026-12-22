import React, { useCallback, useEffect, useRef, useState } from 'react';
import { events, invoke, view } from '@forge/bridge';
import { Box, Button, ButtonGroup, Frame, Inline, Lozenge, SectionMessage, SectionMessageAction, Spinner, Stack, Text, Heading, useTheme, xcss } from '@forge/react';
import { unlicensed, UNLICENSED } from '../engine/licence.js';

/** Call a resolver; resolvers answer { error } for problems a person can act on. */
export async function call(name, payload) {
  let r;
  try {
    r = await invoke(name, payload);
  } catch (e) {
    throw new Error(String((e && e.message) || e).replace(/^.*?There was an error invoking the function - /, ''));
  }
  if (r && r.error) throw new Error(r.error);
  return r;
}

export const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

export function ago(iso, now = Date.now()) {
  if (!iso) return 'never';
  const s = Math.round((now - Date.parse(iso)) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
}

/** "21 Dec 2026, 10:12 CET" in the organisation's time zone. */
export function fmt(iso, timeZone = 'UTC') {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short' }).format(new Date(iso)).replace(' at ', ', ');
  } catch (e) {
    return String(iso).replace('T', ' ').slice(0, 16);
  }
}

/** Pickers show "21 Dec 2026" and "07:01" like the rest of the app, whatever the browser's locale; weeks start on Monday. */
export const DATE_PICKER_FORMAT = { dateFormat: 'D MMM YYYY', weekStartDay: 1 };
export const TIME_PICKER_FORMAT = { timeFormat: 'HH:mm' };

export function fmtDay(iso) {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
  } catch (e) {
    return String(iso).slice(0, 10);
  }
}

export const card = xcss({ padding: 'space.200', borderRadius: 'radius.large', borderColor: 'color.border', borderWidth: 'border.width', borderStyle: 'solid' });

export const Section = ({ title, children, actions }) => (
  <Box xcss={card}>
    <Stack space="space.150">
      {title || actions ? (
        <Inline spread="space-between" alignBlock="center">
          {title ? <Heading as="h3" size="small">{title}</Heading> : <Text> </Text>}
          {actions || null}
        </Inline>
      ) : null}
      {children}
    </Stack>
  </Box>
);

/** Lines of text that belong together. The boxes keep UI Kit from adding a paragraph gap between them. */
export const Lines = ({ children, space = 'space.050' }) => (
  <Stack space={space} alignInline="start">
    {React.Children.toArray(children).map((c, i) => <Box key={i}>{c}</Box>)}
  </Stack>
);

/** Two form fields side by side, each half the width. */
export const Pair = ({ children }) => (
  <Inline space="space.200" alignBlock="start">
    {React.Children.toArray(children).map((c, i) => <Box key={i} xcss={xcss({ width: '50%' })}>{c}</Box>)}
  </Inline>
);

export const Muted = ({ children }) => <Text color="color.text.subtlest" size="small">{children}</Text>;

export const Loading = ({ label = 'Loading' }) => (
  <Inline space="space.100" alignBlock="center">
    <Spinner size="medium" label={label} />
    <Text>{label}…</Text>
  </Inline>
);

export const ErrorBox = ({ error, title = 'That did not work', onRetry }) =>
  error ? (
    <SectionMessage appearance="error" title={title} actions={onRetry ? [<SectionMessageAction key="r" onClick={onRetry}>Try again</SectionMessageAction>] : undefined}>
      <Text>{String(error)}</Text>
    </SectionMessage>
  ) : null;

/** Marketplace copy only: says why buttons answer with an error when the subscription has ended. */
export function LicenceNotice() {
  const [off, setOff] = useState(false);
  useEffect(() => { view.getContext().then((c) => setOff(unlicensed(c))).catch(() => {}); }, []);
  return off ? <SectionMessage appearance="warning" title="No active licence"><Text>{UNLICENSED}</Text></SectionMessage> : null;
}

export const CASE_STATE = {
  needs_assessment: { label: 'Needs assessment', appearance: 'inprogress' },
  affected: { label: 'Affected', appearance: 'removed' },
  fix_planned: { label: 'Fix planned', appearance: 'inprogress' },
  reporting: { label: 'Reporting', appearance: 'moved' },
  not_affected: { label: 'Not affected', appearance: 'success' },
  closed: { label: 'Closed', appearance: 'default' },
};

export const StateLozenge = ({ state, label }) => {
  const s = CASE_STATE[state] || { label: state, appearance: 'default' };
  return <Lozenge appearance={s.appearance} isBold={state === 'reporting'}>{label || s.label}</Lozenge>;
};

export const FIRMWARE_STATUS = {
  on_market: { label: 'On the market', appearance: 'success' },
  end_of_support: { label: 'Support ended', appearance: 'default' },
  in_development: { label: 'In development', appearance: 'new' },
};

export const FirmwareLozenge = ({ status }) => {
  const s = FIRMWARE_STATUS[status] || { label: status, appearance: 'default' };
  return <Lozenge appearance={s.appearance}>{s.label}</Lozenge>;
};

/** Decoded text of a file chosen in a FilePicker (the platform passes base64 or a data URL). */
export function fileText(file) {
  let d = String((file && file.data) || '');
  if (d.startsWith('data:')) d = d.slice(d.indexOf(',') + 1);
  const trimmed = d.trim();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return d;
  try {
    const bin = atob(trimmed);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  } catch (e) {
    return d;
  }
}

/** Poll a job until it finishes. */
export async function waitForJob(resolverName, id, onUpdate, { intervalMs = 2000, maxMs = 16 * 60 * 1000 } = {}) {
  const started = Date.now();
  for (;;) {
    const job = await call(resolverName, { id });
    if (job) onUpdate(job);
    if (job && (job.state === 'done' || job.state === 'failed')) return job;
    if (Date.now() - started > maxMs) return job;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
}

export const JOB_LABEL = {
  setup: 'Setting up Early Warning',
  demo: 'Loading example products',
  check: 'Checking exploited vulnerabilities',
  nightly: 'Nightly check',
  'refresh-index': 'Refreshing the exploited-vulnerability index',
  'add-firmware': 'Adding the firmware version',
};

const JOB_DONE = {
  setup: 'Early Warning is ready',
  demo: 'Example products loaded',
  'refresh-index': 'Index refreshed',
  'add-firmware': 'Firmware version added',
};

export const JobProgress = ({ job }) => {
  if (!job) return null;
  const label = JOB_LABEL[job.type] || 'Working';
  const steps = (job.steps || []).slice(-6);
  if (job.state === 'failed') {
    return (
      <SectionMessage appearance="error" title={`${label} stopped`}>
        <Stack space="space.050">
          <Text>{job.error}</Text>
          <Muted>You can run it again safely.</Muted>
        </Stack>
      </SectionMessage>
    );
  }
  if (job.state === 'done') {
    return (
      <SectionMessage appearance="success" title={JOB_DONE[job.type] || 'Check finished'}>
        <Stack space="space.050">
          <Text>{(job.summary && job.summary.text) || 'Finished.'}</Text>
          {job.summary && job.summary.errors && job.summary.errors.length ? <Muted>{`${plural(job.summary.errors.length, 'warning')}: ${job.summary.errors.slice(0, 3).join(' · ')}`}</Muted> : null}
        </Stack>
      </SectionMessage>
    );
  }
  return (
    <SectionMessage appearance="information" title={`${label}…`}>
      <Stack space="space.050">
        <Inline space="space.100" alignBlock="center">
          <Spinner size="small" label="Working" />
          <Text>{steps.length ? steps[steps.length - 1].msg : 'Queued. It starts within a few seconds.'}</Text>
        </Inline>
        {steps.slice(0, -1).reverse().map((s) => (
          <Muted key={s.at + s.msg}>{s.msg}</Muted>
        ))}
      </Stack>
    </SectionMessage>
  );
};

/* ------------------------------------------------------------ stat tiles -- */

const TILE_TONE = {
  neutral: 'color.background.neutral',
  info: 'color.background.information',
  warning: 'color.background.warning',
  danger: 'color.background.danger',
  success: 'color.background.success',
};

/** A row of numbers: [{key, value, label, tone, detail}]. */
export const Stats = ({ items }) => (
  <Inline space="space.150" grow="fill">
    {items.map((s) => (
      <Box key={s.key} xcss={xcss({ width: `${100 / items.length}%`, padding: 'space.200', borderRadius: 'radius.large', backgroundColor: TILE_TONE[s.tone] || TILE_TONE.neutral })}>
        <Lines>
          <Text size="small" color="color.text.subtle">{s.label}</Text>
          <Heading as="h3" size="large">{String(s.value)}</Heading>
          {s.detail ? <Text size="small" color="color.text.subtle">{s.detail}</Text> : null}
        </Lines>
      </Box>
    ))}
  </Inline>
);

/* -------------------------------------------------------------- timeline -- */

const LANE_HEIGHT = 152; // until the frame has measured itself

/** Notification deadlines to scale, drawn in a Frame (src/timeline). onOpen gets the deadline a person clicks. */
export function Timeline({ lanes, timeZone, now, showCase = false, onOpen }) {
  const theme = useTheme();
  const latest = useRef(null);
  const open = useRef(onOpen);
  const [height, setHeight] = useState(lanes.length * LANE_HEIGHT);
  open.current = onOpen;
  latest.current = { lanes: lanes.map((l) => ({ ...l, showCase })), timeZone, now, mode: theme && theme.colorMode };
  const send = useCallback(() => events.emit('cra-timeline-data', latest.current), []);
  useEffect(() => {
    const subs = [events.on('cra-timeline-ready', send), events.on('cra-timeline-open', (e) => open.current && open.current(e)), events.on('cra-timeline-height', (h) => setHeight(h))];
    return () => subs.forEach((s) => Promise.resolve(s).then((x) => x && x.unsubscribe && x.unsubscribe()).catch(() => {}));
  }, [send]);
  useEffect(() => {
    send();
  }, [JSON.stringify(latest.current)]);
  return <Frame resource="timeline" width="100%" height={`${height}px`} />;
}

/* ------------------------------------------------------------------ tour -- */

const dot = (on) => xcss({ width: on ? '16px' : '6px', height: '6px', borderRadius: 'radius.full', backgroundColor: on ? 'color.background.brand.bold' : 'color.background.neutral' });
const tourCard = xcss({ padding: 'space.200', borderRadius: 'radius.large', backgroundColor: 'color.background.information', borderColor: 'color.border.information', borderWidth: 'border.width', borderStyle: 'solid' });

/**
 * The first-run tour of a screen. It opens by itself the first time a person sees the screen (remembered in Forge
 * storage per account) and again from start(). Steps: [{title, text, tab?}]; onStep shows the tab a step is about.
 */
export function useTour(screen, steps, onStep) {
  const [at, setAt] = useState(null);
  const go = (i) => {
    setAt(i);
    if (i !== null && onStep && steps[i].tab !== undefined) onStep(steps[i].tab);
  };
  useEffect(() => {
    let live = true;
    invoke('tour').then((r) => {
      if (live && r && Array.isArray(r.seen) && !r.seen.includes(screen)) go(0);
    }).catch(() => {});
    return () => { live = false; };
  }, []);
  const finish = () => {
    setAt(null);
    if (onStep) onStep(0);
    invoke('tourSeen', { screen }).catch(() => {});
  };
  const last = at === steps.length - 1;
  const step = at === null ? null : steps[at];
  return {
    start: () => go(0),
    button: <Button appearance="subtle" onClick={() => go(0)}>Take the tour</Button>,
    card: step ? (
      <Box xcss={tourCard}>
        <Stack space="space.150">
          <Lines>
            <Heading as="h3" size="small">{step.title}</Heading>
            <Text>{step.text}</Text>
          </Lines>
          <Inline spread="space-between" alignBlock="center">
            <Inline space="space.050" alignBlock="center">
              {steps.map((s, i) => <Box key={s.title} xcss={dot(i === at)} />)}
              <Box paddingInlineStart="space.100"><Text size="small" color="color.text.subtle">{`${at + 1} of ${steps.length}`}</Text></Box>
            </Inline>
            <ButtonGroup>
              {last ? null : <Button appearance="subtle" onClick={finish}>Skip</Button>}
              {at > 0 ? <Button onClick={() => go(at - 1)}>Back</Button> : null}
              <Button appearance="primary" onClick={last ? finish : () => go(at + 1)}>{last ? 'Done' : 'Next'}</Button>
            </ButtonGroup>
          </Inline>
        </Stack>
      </Box>
    ) : null,
  };
}
