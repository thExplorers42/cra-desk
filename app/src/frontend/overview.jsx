import React, { useCallback, useEffect, useState } from 'react';
import { router } from '@forge/bridge';
import ForgeReconcilerModule, {
  Box, DynamicTable, EmptyState, Inline, Link, LoadingButton, Lozenge, SectionMessage, Stack, Strong, Text, Tooltip, useProductContext, xcss,
} from '@forge/react';
import { call, Section, Muted, Loading, ErrorBox, StateLozenge, FirmwareLozenge, JobProgress, Stats, Timeline, useTour, waitForJob, fmtDay, ago, plural } from './common.jsx';

const ForgeReconciler = ForgeReconcilerModule.default ?? ForgeReconcilerModule;

const STANDING = {
  affected: { label: 'Affected', background: 'color.background.danger' },
  in_range: { label: 'In range', background: 'color.background.danger' },
  suggested_not_affected: { label: 'Likely not affected', background: 'color.background.neutral' },
  not_affected: { label: 'Not affected', background: 'color.background.success' },
  under_investigation: { label: 'Investigating', background: 'color.background.warning' },
  unknown: { label: 'Check by hand', background: 'color.background.warning' },
};
const MATRIX_CASES = 6;

const TOUR = [
  { title: 'Your vulnerability desk at a glance', text: 'Early Warning checks new exploited vulnerabilities against your firmware every night. The tiles show what needs you.' },
  { title: 'Deadlines on one line', text: 'When a person records awareness on a case, its reporting deadlines appear here as a timeline.' },
  { title: 'Cases and firmware', text: 'Open a case to decide, plan the fix and prepare notifications. The matrix shows which firmware each case touches.' },
];

function Headline({ data }) {
  const count = (s) => (data.counts.find((c) => c.state === s) || { n: 0 }).n;
  const next = data.deadlines.due[0];
  const shipped = data.firmware.filter((f) => f.status !== 'in_development');
  const hit = shipped.filter((f) => f.cases.some((c) => c.standing === 'affected' || c.standing === 'in_range'));
  return (
    <Stats items={[
      { key: 'next', label: 'Next deadline', value: next ? next.left.replace(/ left$/, '') : 'None', detail: next ? `${next.label} · ${next.caseKey}` : 'No clock is running', tone: next ? (next.overdue ? 'danger' : 'warning') : 'neutral' },
      { key: 'assess', label: 'To assess', value: count('needs_assessment'), detail: count('needs_assessment') === 1 ? 'case' : 'cases', tone: count('needs_assessment') ? 'info' : 'neutral' },
      { key: 'report', label: 'Reporting', value: count('reporting'), detail: count('reporting') === 1 ? 'case' : 'cases', tone: count('reporting') ? 'warning' : 'neutral' },
      { key: 'fw', label: 'Firmware exposed', value: `${hit.length} of ${shipped.length}`, detail: 'shipped versions', tone: hit.length ? 'danger' : 'success' },
    ]} />
  );
}

function Deadlines({ data }) {
  const { due, waiting } = data.deadlines;
  const lanes = data.timeline || [];
  return (
    <Stack space="space.150">
      {lanes.length ? <Timeline lanes={lanes} timeZone={data.timeZone} now={data.now} showCase onOpen={(e) => router.navigate(`/browse/${e.caseKey}`)} /> : null}
      {due.length ? (
        <DynamicTable
          head={{ cells: [{ key: 'left', content: 'Time left' }, { key: 'stage', content: 'Stage' }, { key: 'product', content: 'Product' }, { key: 'case', content: 'Case' }, { key: 'due', content: 'Due' }] }}
          rows={due.map((d) => ({
            key: `${d.caseKey}-${d.product}-${d.stage}`,
            cells: [
              { key: 'left', content: <Lozenge appearance={d.overdue ? 'removed' : 'inprogress'} isBold={d.overdue}>{d.left}</Lozenge> },
              { key: 'stage', content: <Tooltip content={d.rule}><Text>{d.label}</Text></Tooltip> },
              { key: 'product', content: d.product },
              { key: 'case', content: <Link href={`/browse/${d.caseKey}`}>{d.caseKey}</Link> },
              { key: 'due', content: d.dueText },
            ],
          }))}
        />
      ) : null}
      {waiting.map((w) => (
        <Text key={`${w.caseKey}-${w.product}-${w.stage}`}>
          <Link href={`/browse/${w.caseKey}`}>{w.caseKey}</Link>{` ${w.label} for ${w.product}: waiting for ${w.waitingFor}`}
        </Text>
      ))}
    </Stack>
  );
}

function Cases({ data }) {
  return (
    <DynamicTable
      head={{ cells: [{ key: 'case', content: 'Case', width: 46 }, { key: 'state', content: 'Status', width: 18 }, { key: 'next', content: 'Next deadline', width: 20 }, { key: 'listed', content: 'Exploited since', width: 16 }] }}
      rows={data.cases.map((c) => ({
        key: c.key,
        cells: [
          { key: 'case', content: <Stack space="space.025"><Link href={`/browse/${c.key}`}>{c.key}</Link><Text size="small">{c.title}</Text></Stack> },
          { key: 'state', content: <StateLozenge state={c.state} /> },
          { key: 'next', content: c.nextDeadline ? <Tooltip content={c.nextDeadline.dueText}><Text>{c.nextDeadline.left}</Text></Tooltip> : '—' },
          { key: 'listed', content: c.dateAdded ? <Tooltip content={c.listedBy.join(', ')}><Text>{fmtDay(c.dateAdded)}</Text></Tooltip> : '—' },
        ],
      }))}
      emptyView={<EmptyState header="No open cases" description="A case opens here when an exploited vulnerability touches firmware you ship." />}
    />
  );
}

/** Firmware versions against open cases; each coloured cell is how the version stands on that case. */
function Matrix({ data }) {
  const open = data.cases.filter((c) => c.state !== 'closed');
  const cols = open.slice(0, MATRIX_CASES);
  return (
    <Stack space="space.100">
      <DynamicTable
        head={{ cells: [{ key: 'fw', content: 'Firmware', width: 28 }, ...cols.map((c) => ({ key: c.key, content: c.key, width: 72 / Math.max(1, cols.length) }))] }}
        rows={data.firmware.map((f) => ({
          key: f.key,
          cells: [
            { key: 'fw', content: <Stack space="space.025" alignInline="start"><Text><Strong>{`${f.product} ${f.version}`}</Strong></Text>{f.status === 'on_market' ? <Muted>{f.kernel ? `Linux ${f.kernel}` : ''}</Muted> : <FirmwareLozenge status={f.status} />}</Stack> },
            ...cols.map((c) => {
              const hit = f.cases.find((x) => x.caseKey === c.key);
              const s = hit && (STANDING[hit.standing] || STANDING.unknown);
              return { key: c.key, content: s ? <Box xcss={xcss({ paddingBlock: 'space.075', paddingInline: 'space.100', borderRadius: 'radius.medium', backgroundColor: s.background })}><Text size="small">{s.label}</Text></Box> : <Muted>—</Muted> };
            }),
          ],
        }))}
        emptyView={<EmptyState header="No firmware yet" description="Add your products in Jira settings › Marketplace apps › Early Warning." />}
      />
      {open.length > cols.length ? <Muted>{`${plural(open.length - cols.length, 'more case')} in the table above.`}</Muted> : null}
    </Stack>
  );
}

const App = () => {
  const context = useProductContext();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [job, setJob] = useState(null);
  const tour = useTour('overview', TOUR);
  const load = useCallback(async () => {
    try {
      setData(await call('overview'));
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  const checkNow = async () => {
    try {
      const { jobId } = await call('overviewCheckNow');
      setJob({ id: jobId, type: 'check', state: 'queued', steps: [] });
      await waitForJob('overviewJob', jobId, setJob);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  if (error) return <ErrorBox error={error} title="CRA overview could not load" />;
  if (!data) return <Loading />;
  if (!data.setupDone) return <SectionMessage appearance="information" title="Early Warning is not set up yet"><Text>A Jira admin can set it up in Jira settings › Marketplace apps › Early Warning.</Text></SectionMessage>;
  const here = context && context.extension && context.extension.project && context.extension.project.key;
  if (here && data.projects.service && here !== data.projects.service) {
    return (
      <SectionMessage appearance="information" title="CRA overview belongs to another project">
        <Text>Early Warning keeps its exposure cases in <Link href={`/jira/servicedesk/projects/${data.projects.service}/queues`}>{data.projects.service}</Link>. Open CRA overview there.</Text>
      </SectionMessage>
    );
  }
  const last = data.lastCheck;
  const running = job && (job.state === 'queued' || job.state === 'running');
  return (
    <Stack space="space.300">
      <Inline spread="space-between" alignBlock="center">
        <Muted>{last ? `Last check ${ago(last.at)} · ${last.exploited.toLocaleString('en')} exploited CVEs read, ${last.candidates} added since ${fmtDay(last.since)}` : 'The first check runs tonight.'}</Muted>
        <Inline space="space.100" alignBlock="center">
          {tour.button}
          <LoadingButton isLoading={running} onClick={checkNow}>Check now</LoadingButton>
        </Inline>
      </Inline>
      {tour.card}
      <JobProgress job={job} />
      <Headline data={data} />
      {data.deadlines.due.length || data.deadlines.waiting.length ? <Section title="Deadlines"><Deadlines data={data} /></Section> : null}
      <Section title="Cases"><Cases data={data} /></Section>
      <Section title="Exposure by firmware"><Matrix data={data} /></Section>
      <Muted>Deadlines follow the awareness time recorded on each case. Not legal advice.</Muted>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
