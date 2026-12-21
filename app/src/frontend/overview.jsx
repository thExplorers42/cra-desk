import React, { useCallback, useEffect, useState } from 'react';
import ForgeReconcilerModule, {
  DynamicTable, EmptyState, Inline, Link, LoadingButton, Lozenge, SectionMessage, Stack, Strong, Text, Tooltip, useProductContext,
} from '@forge/react';
import { call, Section, Muted, Loading, ErrorBox, StateLozenge, FirmwareLozenge, JobProgress, waitForJob, fmt, fmtDay, ago, plural } from './common.jsx';

const ForgeReconciler = ForgeReconcilerModule.default ?? ForgeReconcilerModule;

const STANDING = {
  affected: { label: 'Affected', appearance: 'removed' },
  in_range: { label: 'In range', appearance: 'removed' },
  suggested_not_affected: { label: 'Suggested not affected', appearance: 'default' },
  not_affected: { label: 'Not affected', appearance: 'success' },
  under_investigation: { label: 'Investigating', appearance: 'moved' },
  unknown: { label: 'Check by hand', appearance: 'moved' },
};

function DueNext({ data }) {
  const { due, waiting } = data.deadlines;
  if (!due.length && !waiting.length) {
    return <Text>No notification clock is running. Clocks start only when someone records awareness on a case.</Text>;
  }
  return (
    <Stack space="space.150">
      {due.length ? (
        <DynamicTable
          head={{ cells: [{ key: 'left', content: 'Time left' }, { key: 'stage', content: 'Stage' }, { key: 'product', content: 'Product' }, { key: 'case', content: 'Case' }, { key: 'due', content: 'Due' }] }}
          rows={due.map((d) => ({
            key: `${d.caseKey}-${d.product}-${d.stage}`,
            cells: [
              { key: 'left', content: <Lozenge appearance={d.overdue ? 'removed' : 'inprogress'} isBold={d.overdue}>{d.left}</Lozenge> },
              { key: 'stage', content: <Tooltip content={d.rule}><Text>{d.label}</Text></Tooltip> },
              { key: 'product', content: d.product },
              { key: 'case', content: <Link href={`/browse/${d.caseKey}`}>{`${d.caseKey} · ${d.cveId}`}</Link> },
              { key: 'due', content: d.dueText },
            ],
          }))}
        />
      ) : null}
      {waiting.length ? (
        <Stack space="space.050">
          <Text><Strong>Waiting</Strong></Text>
          {waiting.map((w) => (
            <Text key={`${w.caseKey}-${w.product}-${w.stage}`}>
              <Link href={`/browse/${w.caseKey}`}>{w.caseKey}</Link>{` ${w.label} for ${w.product}: ${String(w.waitingFor || '').replace(/\.$/, '').toLowerCase()}.`}
            </Text>
          ))}
        </Stack>
      ) : null}
      <Muted>Deadlines are calculated from the awareness time recorded on each case. You remain responsible for deciding and submitting on the ENISA Single Reporting Platform.</Muted>
    </Stack>
  );
}

function Cases({ data }) {
  return (
    <DynamicTable
      head={{ cells: [{ key: 'case', content: 'Case' }, { key: 'state', content: 'Status' }, { key: 'affected', content: 'Shipped firmware affected' }, { key: 'listed', content: 'On the exploited list since' }] }}
      rows={data.cases.map((c) => ({
        key: c.key,
        cells: [
          { key: 'case', content: <Stack space="space.025"><Link href={`/browse/${c.key}`}>{c.key}</Link><Text size="small">{c.title}</Text></Stack> },
          { key: 'state', content: <Stack space="space.050" alignInline="start"><StateLozenge state={c.state} />{c.nextDeadline ? <Muted>{`${c.nextDeadline.label}: ${c.nextDeadline.left}`}</Muted> : null}</Stack> },
          { key: 'affected', content: c.affected.length ? c.affected.join(', ') : '—' },
          { key: 'listed', content: c.dateAdded ? `${fmtDay(c.dateAdded)} (${c.listedBy.join(', ')})` : '—' },
        ],
      }))}
      emptyView={<EmptyState header="No exposure cases" description="No exploited vulnerability touches the firmware you ship since the start date. The check runs every night." />}
    />
  );
}

function Firmware({ data }) {
  return (
    <DynamicTable
      head={{ cells: [{ key: 'fw', content: 'Firmware' }, { key: 'status', content: 'Status' }, { key: 'cases', content: 'Open cases' }] }}
      rows={data.firmware.map((f) => ({
        key: f.key,
        cells: [
          { key: 'fw', content: <Stack space="space.025"><Text><Strong>{`${f.product} ${f.version}`}</Strong></Text><Muted>{`${f.kernel ? `Linux ${f.kernel}` : ''}${f.markets.length ? ` · ${f.markets.length} EU markets` : ''}`}</Muted></Stack> },
          { key: 'status', content: <FirmwareLozenge status={f.status} /> },
          {
            key: 'cases',
            content: f.cases.length ? (
              <Inline space="space.100" shouldWrap>
                {f.cases.map((c) => {
                  const s = STANDING[c.standing] || STANDING.unknown;
                  return (
                    <Inline key={c.caseKey} space="space.050" alignBlock="center">
                      <Link href={`/browse/${c.caseKey}`}>{c.caseKey}</Link>
                      <Lozenge appearance={s.appearance}>{s.label}</Lozenge>
                    </Inline>
                  );
                })}
              </Inline>
            ) : <Lozenge appearance="success">No open case</Lozenge>,
          },
        ],
      }))}
    />
  );
}

const App = () => {
  const context = useProductContext();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [job, setJob] = useState(null);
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
  if (!data.setupDone) return <SectionMessage appearance="information" title="CRA Desk is not set up yet"><Text>A Jira admin can set it up in Apps › Manage your apps › CRA Desk.</Text></SectionMessage>;
  const here = context && context.extension && context.extension.project && context.extension.project.key;
  if (here && data.projects.service && here !== data.projects.service) {
    return (
      <SectionMessage appearance="information" title="CRA overview belongs to another project">
        <Text>CRA Desk keeps its exposure cases in <Link href={`/jira/servicedesk/projects/${data.projects.service}/queues`}>{data.projects.service}</Link>. Open CRA overview there.</Text>
      </SectionMessage>
    );
  }
  const last = data.lastCheck;
  const running = job && (job.state === 'queued' || job.state === 'running');
  return (
    <Stack space="space.300">
      <Inline spread="space-between" alignBlock="center">
        <Inline space="space.100" alignBlock="center" shouldWrap>
          {data.counts.map((c) => <StateLozenge key={c.state} state={c.state} label={`${c.n} ${c.label.toLowerCase()}`} />)}
        </Inline>
        <LoadingButton isLoading={running} onClick={checkNow}>Check now</LoadingButton>
      </Inline>
      <JobProgress job={job} timeZone={data.timeZone} />
      <Section title="Due next"><DueNext data={data} /></Section>
      <Section title="Exposure cases"><Cases data={data} /></Section>
      <Section title="Firmware you ship and build"><Firmware data={data} /></Section>
      <Muted>
        {last
          ? `Last check ${ago(last.at)} (${fmt(last.at, data.timeZone)}): ${last.exploited.toLocaleString('en')} exploited CVEs read, ${plural(last.candidates, 'CVE')} added since ${fmtDay(last.since)}. Exploited-vulnerability data as of ${fmtDay(data.index.builtAt)}.`
          : 'No check has run yet.'}
      </Muted>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
