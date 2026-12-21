import React from 'react';
import { invoke } from '@forge/bridge';
import { Box, Inline, Lozenge, SectionMessage, Spinner, Stack, Text, Heading, xcss } from '@forge/react';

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
    return new Intl.DateTimeFormat('en-GB', { timeZone, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short' }).format(new Date(iso));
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

export const card = xcss({ padding: 'space.200', borderRadius: 'border.radius.200', borderColor: 'color.border', borderWidth: 'border.width', borderStyle: 'solid' });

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

export const Muted = ({ children }) => <Text color="color.text.subtlest" size="small">{children}</Text>;

export const Loading = ({ label = 'Loading' }) => (
  <Inline space="space.100" alignBlock="center">
    <Spinner size="medium" label={label} />
    <Text>{label}…</Text>
  </Inline>
);

export const ErrorBox = ({ error, title = 'That did not work' }) =>
  error ? (
    <SectionMessage appearance="error" title={title}>
      <Text>{String(error)}</Text>
    </SectionMessage>
  ) : null;

export const CASE_STATE = {
  needs_assessment: { label: 'Needs assessment', appearance: 'moved' },
  affected: { label: 'Affected', appearance: 'removed' },
  fix_planned: { label: 'Fix planned', appearance: 'inprogress' },
  reporting: { label: 'Reporting', appearance: 'removed' },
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
  setup: 'Setting up CRA Desk',
  demo: 'Loading the demo product line',
  check: 'Checking exploited vulnerabilities',
  nightly: 'Nightly check',
  'refresh-index': 'Refreshing the exploited-vulnerability index',
  'add-firmware': 'Adding the firmware version',
};

export const JobProgress = ({ job, timeZone }) => {
  if (!job) return null;
  const label = JOB_LABEL[job.type] || 'Working';
  const steps = (job.steps || []).slice(-6);
  if (job.state === 'failed') {
    return (
      <SectionMessage appearance="error" title={`${label} stopped`}>
        <Stack space="space.050">
          <Text>{job.error}</Text>
          <Muted>Run it again: every step checks what already exists.</Muted>
        </Stack>
      </SectionMessage>
    );
  }
  if (job.state === 'done') {
    return (
      <SectionMessage appearance="success" title={`${label}: done`}>
        <Stack space="space.050">
          <Text>{(job.summary && job.summary.text) || 'Finished.'}</Text>
          {job.summary && job.summary.errors && job.summary.errors.length ? <Muted>{`${plural(job.summary.errors.length, 'warning')}: ${job.summary.errors.slice(0, 3).join(' · ')}`}</Muted> : null}
          {job.finishedAt ? <Muted>{`Finished ${fmt(job.finishedAt, timeZone)}`}</Muted> : null}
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
