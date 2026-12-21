import React, { useCallback, useEffect, useMemo, useState } from 'react';
import ForgeReconcilerModule, {
  Badge, Box, Button, ButtonGroup, Checkbox, DatePicker, DynamicTable, Heading, Inline, Label, Link, LoadingButton, Lozenge, Modal, ModalBody,
  ModalFooter, ModalHeader, ModalTitle, ModalTransition, RadioGroup, RequiredAsterisk, SectionMessage, SectionMessageAction, Select, Stack, Strong,
  Tab, TabList, TabPanel, Tabs, Text, TextArea, Textfield, TimePicker, Tooltip, User,
} from '@forge/react';
import { events } from '@forge/bridge';
import { call, Section, Muted, Loading, ErrorBox, StateLozenge, FirmwareLozenge, fmt, plural, DATE_PICKER_FORMAT, TIME_PICKER_FORMAT } from './common.jsx';
import { computeStages, wallClockToIso } from '../engine/deadlines.js';
import { planFixSummary } from '../engine/fixplan.js';
import { exposureLine, shortVerdict, sharedCodeReason } from '../engine/exposureview.js';

const ForgeReconciler = ForgeReconcilerModule.default ?? ForgeReconcilerModule;

const VERDICT = {
  affected: { label: 'In range', appearance: 'removed' },
  not_affected: { label: 'Not affected', appearance: 'success' },
  unknown: { label: 'Check by hand', appearance: 'moved' },
};
const DECISION = {
  affected: { label: 'Affected', appearance: 'removed' },
  not_affected: { label: 'Not affected', appearance: 'success' },
  under_investigation: { label: 'Under investigation', appearance: 'moved' },
};
const STAGE_STATE = {
  submitted: { label: 'Submitted', appearance: 'success' },
  covered: { label: 'Covered', appearance: 'success' },
  open: { label: 'Due', appearance: 'inprogress' },
  overdue: { label: 'Overdue', appearance: 'removed' },
  waiting: { label: 'Waiting', appearance: 'default' },
};
// What starts a waiting stage's clock, by notification type (the Record button beside it records the stage's own submission).
const WAITING_NEXT = {
  aev: 'Record it on the Fix tab, or release the fixed version in Jira.',
  si: 'Record its submission above.',
};
const REQUIREMENT = { Mandatory: 'removed', Required: 'moved', 'Required if available': 'default', Optional: 'default' };

const Who = ({ id }) => (id ? <User accountId={id} /> : <Text>CRA Desk</Text>);

/* ------------------------------------------------------------ small parts -- */

function Confirm({ title, children, confirmLabel = 'Confirm', appearance = 'primary', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const go = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };
  return (
    <Modal onClose={onClose} width="medium">
      <ModalHeader><ModalTitle>{title}</ModalTitle></ModalHeader>
      <ModalBody>
        <Stack space="space.150">
          {children}
          <ErrorBox error={error} />
        </Stack>
      </ModalBody>
      <ModalFooter>
        <ButtonGroup>
          <Button appearance="subtle" onClick={onClose}>Cancel</Button>
          <LoadingButton appearance={appearance} isLoading={busy} onClick={go}>{confirmLabel}</LoadingButton>
        </ButtonGroup>
      </ModalFooter>
    </Modal>
  );
}

function DateTimeInput({ id, label, date, time, onDate, onTime, timeZone, required }) {
  return (
    <Stack space="space.050">
      <Label labelFor={id}>{label}{required ? <RequiredAsterisk /> : null}</Label>
      <Inline space="space.100" alignBlock="center">
        <DatePicker id={id} value={date} onChange={onDate} {...DATE_PICKER_FORMAT} placeholder={required ? undefined : 'Date'} />
        <TimePicker value={time} onChange={onTime} timeIsEditable {...TIME_PICKER_FORMAT} placeholder="hh:mm" />
        <Muted>{timeZone}</Muted>
      </Inline>
    </Stack>
  );
}

/* --------------------------------------------------------------- exposure -- */

function DecideModal({ data, preset, onClose, act }) {
  const c = data.case;
  const rows = c.rows.filter((r) => r.needsDecision);
  const [selected, setSelected] = useState(() => new Set(preset ? preset.keys : rows.filter((r) => !r.decision).map((r) => r.firmwareKey)));
  const [status, setStatus] = useState(preset ? preset.status : 'affected');
  const firstSuggested = rows.find((r) => r.suggestion && r.suggestion.status === 'not_affected');
  const [justification, setJustification] = useState(data.justifications.find((j) => j.value === ((firstSuggested && firstSuggested.suggestion.justification) || 'vulnerable_code_not_present')));
  const [note, setNote] = useState('');
  const toggle = (key) => {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setSelected(next);
  };
  return (
    <Confirm
      title="Record a decision"
      confirmLabel="Record decision"
      onClose={onClose}
      onConfirm={() => act('decide', { decisions: [...selected].map((firmwareKey) => ({ firmwareKey, status, justification: status === 'not_affected' ? justification && justification.value : null })), note })}
    >
      <Stack space="space.050">
        <Text><Strong>Firmware versions</Strong></Text>
        {rows.map((r) => (
          <Checkbox key={r.firmwareKey} value={r.firmwareKey} isChecked={selected.has(r.firmwareKey)} onChange={() => toggle(r.firmwareKey)} label={`${r.product} ${r.version}${r.decision ? ` (now: ${r.decision.statusLabel.toLowerCase()})` : ''}`} />
        ))}
      </Stack>
      <Stack space="space.050">
        <Text><Strong>Decision</Strong></Text>
        <RadioGroup name="status" value={status} onChange={(e) => setStatus(e.target.value)} options={data.decisions.map((d) => ({ name: 'status', value: d.value, label: d.label }))} />
      </Stack>
      {status === 'not_affected' ? (
        <Stack space="space.050">
          <Label labelFor="justification">Why it is not affected (VEX justification)<RequiredAsterisk /></Label>
          <Select inputId="justification" options={data.justifications} value={justification} onChange={setJustification} />
        </Stack>
      ) : null}
      <Stack space="space.050">
        <Label labelFor="note">Note</Label>
        <TextArea id="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional: what you checked" />
      </Stack>
    </Confirm>
  );
}

function ExposureTab({ data, act, open }) {
  const c = data.case;
  const shared = sharedCodeReason(c.rows);
  const rows = c.rows.map((r) => {
    const v = VERDICT[r.verdict.status] || VERDICT.unknown;
    const d = r.decision ? DECISION[r.decision.status] : null;
    return {
      key: r.firmwareKey,
      cells: [
        {
          key: 'fw',
          content: (
            <Stack space="space.050" alignInline="start">
              <Text><Strong>{`${r.product} ${r.version}`}</Strong></Text>
              <FirmwareLozenge status={r.firmwareStatus} />
              <Muted>{`${r.component.name} ${r.component.version || ''}`}</Muted>
            </Stack>
          ),
        },
        {
          key: 'verdict',
          content: (
            <Stack space="space.050" alignInline="start">
              <Lozenge appearance={v.appearance}>{v.label}</Lozenge>
              <Tooltip content={r.verdict.explanation}><Text size="small">{shortVerdict(r)}</Text></Tooltip>
              {!shared && r.exposure && r.exposure.reasons && r.exposure.reasons.length ? <Muted>{r.exposure.reasons[0]}</Muted> : null}
            </Stack>
          ),
        },
        {
          key: 'decision',
          content: r.decision ? (
            <Stack space="space.050" alignInline="start">
              <Lozenge appearance={d.appearance} isBold>{r.decision.statusLabel}</Lozenge>
              {r.decision.justificationLabel ? <Text size="small">{r.decision.justificationLabel}</Text> : null}
              <Who id={r.decision.by} />
              {r.decision.source && r.decision.source !== 'person' ? <Muted>{`via ${r.decision.source}`}</Muted> : null}
              {r.coveredBy ? <Muted>{`Reported in the ${r.coveredBy} notification`}</Muted> : <Button appearance="subtle" spacing="compact" onClick={() => open('undoDecision', r)}>Undo</Button>}
            </Stack>
          ) : r.needsDecision ? (
            <Stack space="space.050" alignInline="start">
              {r.suggestion && DECISION[r.suggestion.status] ? (
                <Tooltip content={r.suggestion.text}><Text size="small">{`Suggested: ${DECISION[r.suggestion.status].label.toLowerCase()}`}</Text></Tooltip>
              ) : <Text size="small">Needs a decision.</Text>}
              <Button spacing="compact" onClick={() => open('decide', { keys: [r.firmwareKey], status: r.suggestion && r.suggestion.status ? r.suggestion.status : 'affected' })}>Decide</Button>
            </Stack>
          ) : (
            <Muted>{r.shipped ? 'No decision needed' : 'Not shipped yet'}</Muted>
          ),
        },
      ],
    };
  });
  return (
    <Stack space="space.200">
      <Stack space="space.050">
        <Text><Strong>{exposureLine(c.rows)}</Strong></Text>
        {shared ? <Text>{`Code presence, for every version in range: ${shared}`}</Text> : null}
      </Stack>
      <DynamicTable
        head={{ cells: [{ key: 'fw', content: 'Firmware', width: 30 }, { key: 'verdict', content: shared ? 'Verdict' : 'Verdict and evidence', width: 36 }, { key: 'decision', content: 'Decision', width: 34 }] }}
        rows={rows}
      />
      <Muted>{`Verdicts compare each SBOM component version with the affected ranges of the ${c.sources && c.sources.cna ? `CVE record of ${c.sources.cnaName}` : 'CVE record'} and NVD (analysed ${fmt(c.analysedAt, c.timeZone)}). Point at a verdict to read its rule. A person confirms every decision.`}</Muted>
    </Stack>
  );
}

/* -------------------------------------------------------------------- fix -- */

function PlanFixModal({ data, item, onClose, act }) {
  const c = data.case;
  const cand = item.candidate;
  // A version already on the market cannot carry a new fix task: there, the fix is available (Record fix available).
  const [version, setVersion] = useState(cand && cand.firmwareStatus === 'in_development' ? cand.version : '');
  const [edited, setEdited] = useState(null);
  const summary = edited === null ? planFixSummary(item, version.trim(), c.cveId) : edited;
  return (
    <Confirm title={`Plan the fix for ${item.product}`} confirmLabel={`Create task in ${data.projects.firmware}`} onClose={onClose} onConfirm={() => act('planFix', { product: item.product, firmwareVersion: version, summary })}>
      <Text>{`Creates a task in ${data.projects.firmware} with the fix version "${item.product} ${version || '…'}", linked to this case. Releasing that version later records that a corrective measure is available.`}</Text>
      <Stack space="space.050">
        <Label labelFor="fwv">Firmware version that will contain the fix<RequiredAsterisk /></Label>
        <Textfield id="fwv" value={version} onChange={(e) => setVersion(e.target.value)} placeholder={`A new ${item.product} version, for example a patch of ${item.affectedVersions[item.affectedVersions.length - 1]}`} />
      </Stack>
      <Stack space="space.050">
        <Label labelFor="sum">Task summary<RequiredAsterisk /></Label>
        <Textfield id="sum" value={summary} onChange={(e) => setEdited(e.target.value)} />
      </Stack>
    </Confirm>
  );
}

function FixAvailableModal({ data, item, onClose, act }) {
  const [version, setVersion] = useState(item.fix ? item.fix.firmwareVersion : item.candidate ? item.candidate.version : '');
  const [date, setDate] = useState(data.nowWall.date);
  const [time, setTime] = useState(data.nowWall.time);
  return (
    <Confirm title={`Fix available for ${item.product}`} confirmLabel="Record fix available" onClose={onClose} onConfirm={() => act('recordFixAvailable', { product: item.product, firmwareVersion: version, date, time })}>
      <Text>Record when a corrective or mitigating measure became available to users. For an actively exploited vulnerability, the final report is due no later than 14 days after this time.</Text>
      <Stack space="space.050">
        <Label labelFor="fixv">Firmware version with the fix<RequiredAsterisk /></Label>
        <Textfield id="fixv" value={version} onChange={(e) => setVersion(e.target.value)} />
      </Stack>
      <DateTimeInput id="fixat" label="Available since" date={date} time={time} onDate={setDate} onTime={setTime} timeZone={data.case.timeZone} required />
    </Confirm>
  );
}

function FixTab({ data, open }) {
  const c = data.case;
  if (!c.fixes.length) return <Text>No shipped version is decided or found affected, so there is nothing to fix on this case.</Text>;
  return (
    <Stack space="space.200">
      {c.fixes.map((f) => (
        <Section key={f.product} title={f.product}>
          <Text>{`Affected: ${f.affectedVersions.join(', ')}. ${f.fixedIn.length ? `Fixed upstream in ${f.componentLabel} ${f.fixedIn.join(' and ')}.` : ''}`}</Text>
          {f.candidate ? (
            <SectionMessage appearance={f.candidate.firmwareStatus === 'in_development' ? 'information' : 'success'} title={`${f.product} ${f.candidate.version} already contains the fix`}>
              <Text>{`${f.candidate.statusLabel}. ${f.candidate.why}`}</Text>
            </SectionMessage>
          ) : null}
          {f.fix ? (
            <Stack space="space.050">
              {f.fix.taskKey ? <Text>Fix task <Link href={`/browse/${f.fix.taskKey}`}>{f.fix.taskKey}</Link>{`, fix version "${f.fix.versionName}".`}</Text> : null}
              {f.fix.availableAt ? <Text><Strong>{`Fix available since ${fmt(f.fix.availableAt, c.timeZone)}`}</Strong>{` (firmware ${f.fix.firmwareVersion}).`}</Text> : <Text>Not released yet.</Text>}
            </Stack>
          ) : null}
          <Inline><ButtonGroup>
            {!f.fix || !f.fix.taskKey ? <Button appearance={f.candidate && f.candidate.firmwareStatus !== 'in_development' ? 'default' : 'primary'} onClick={() => open('planFix', f)}>{`Plan fix in ${data.projects.firmware}`}</Button> : null}
            {!f.fix || !f.fix.availableAt ? <Button appearance={f.candidate && f.candidate.firmwareStatus !== 'in_development' ? 'primary' : 'default'} onClick={() => open('fixAvailable', f)}>Record fix available</Button> : <Button appearance="subtle" onClick={() => open('undoFix', f)}>Undo fix available</Button>}
          </ButtonGroup></Inline>
        </Section>
      ))}
    </Stack>
  );
}

/* ---------------------------------------------------------- notifications -- */

function AwarenessModal({ data, onClose, act }) {
  const c = data.case;
  const products = c.fixes.map((f) => f.product);
  const fallback = [...new Set(c.rows.filter((r) => r.shipped).map((r) => r.product))];
  const choices = products.length ? products : fallback;
  // One notification per product and type: a product whose clocks already run for that type cannot be chosen again.
  const running = (t) => new Set(c.notifications.filter((n) => n.type === t).map((n) => n.productName));
  const free = choices.filter((p) => !running('aev').has(p));
  // Exploitation is per product: preselect the products the linked evidence names; with none named, every affected
  // product the first time, and none when adding another product.
  const mentions = (e, p) => `${e.summary} ${e.excerpt || ''}`.toLowerCase().includes(p.toLowerCase());
  const named = free.filter((p) => c.evidence.some((e) => mentions(e, p)));
  const [type, setType] = useState('aev');
  const taken = running(type);
  const [date, setDate] = useState(data.nowWall.date);
  const [time, setTime] = useState(data.nowWall.time);
  const [chosen, setChosen] = useState(new Set(named.length ? named : c.notifications.length ? [] : free));
  // The basis is prefilled from evidence about a product that can still be chosen, never from another product's report.
  const ev = c.evidence.find((e) => free.some((p) => mentions(e, p))) || (c.notifications.length ? null : c.evidence[0]);
  const [evidence, setEvidence] = useState(ev ? `${ev.issueKey}: ${ev.summary}. ${ev.excerpt || ''}`.slice(0, 600) : '');
  const [occurredDate, setOccurredDate] = useState('');
  const [occurredTime, setOccurredTime] = useState('');
  const [malicious, setMalicious] = useState('Unknown');
  const awarenessAt = wallClockToIso(date, time, c.timeZone);
  const preview = useMemo(() => {
    if (!awarenessAt) return null;
    try {
      return computeStages({ type, awarenessAt, submissions: {} }, { timeZone: c.timeZone });
    } catch (e) {
      return null;
    }
  }, [type, awarenessAt]);
  const toggle = (p) => {
    const next = new Set(chosen);
    if (next.has(p)) next.delete(p);
    else next.add(p);
    setChosen(next);
  };
  return (
    <Confirm title="Record awareness" confirmLabel="Record awareness and start the clocks" appearance="warning" onClose={onClose}
      onConfirm={() => act('recordAwareness', { type, awarenessDate: date, awarenessTime: time, products: [...chosen].filter((p) => !taken.has(p)), evidence, occurredDate: occurredDate || null, occurredTime: occurredTime || null, suspectedMalicious: malicious })}>
      <Text>Record the time you became aware, with a reasonable degree of certainty, that this vulnerability is actively exploited in your product (or that a severe incident affects it). It can be earlier than now. Being on an exploited list alone is not awareness.</Text>
      <RadioGroup name="type" value={type} onChange={(e) => setType(e.target.value)} options={data.notificationTypes.map((t) => ({ name: 'type', value: t.key, label: `${t.label} (${t.article})` }))} />
      <DateTimeInput id="aware" label="Aware since" date={date} time={time} onDate={setDate} onTime={setTime} timeZone={c.timeZone} required />
      <Stack space="space.050">
        <Text><Strong>Products</Strong><RequiredAsterisk /></Text>
        {choices.map((p) => <Checkbox key={p} value={p} label={taken.has(p) ? `${p} (clocks already running)` : p} isChecked={chosen.has(p) && !taken.has(p)} isDisabled={taken.has(p)} onChange={() => toggle(p)} />)}
        <Muted>{`One SRP notification per product where the vulnerability is exploited. The affected firmware versions of each product are included.${named.length && named.length < free.length ? ` Preselected: ${named.join(', ')}, named in the linked evidence.` : ''}`}</Muted>
      </Stack>
      <Stack space="space.050">
        <Label labelFor="basis">What your awareness is based on<RequiredAsterisk /></Label>
        <TextArea id="basis" minimumRows={4} value={evidence} onChange={(e) => setEvidence(e.target.value)} placeholder="For example: customer report CRA-12 of rooted routers on firmware 3.0, with the exploit binary found on the device." />
      </Stack>
      <DateTimeInput id="occurred" label="When the exploitation occurred (if known)" date={occurredDate} time={occurredTime} onDate={setOccurredDate} onTime={setOccurredTime} timeZone={c.timeZone} />
      {type === 'si' ? (
        <Stack space="space.050">
          <Text><Strong>Suspected unlawful or malicious act</Strong></Text>
          <RadioGroup name="malicious" value={malicious} onChange={(e) => setMalicious(e.target.value)} options={['Yes', 'No', 'Unknown'].map((v) => ({ name: 'malicious', value: v, label: v }))} />
        </Stack>
      ) : null}
      {preview ? (
        <SectionMessage appearance="warning" title="The clocks will run from this time">
          <Stack space="space.050">
            {preview.map((s) => <Text key={s.key}>{`${s.label}: ${s.dueAt ? `due ${fmt(s.dueAt, c.timeZone)}` : `waiting for ${s.waitingFor}`}`}</Text>)}
          </Stack>
        </SectionMessage>
      ) : null}
    </Confirm>
  );
}

function SubmissionModal({ data, n, stage, onClose, act }) {
  const [kind, setKind] = useState('submitted');
  const [date, setDate] = useState(data.nowWall.date);
  const [time, setTime] = useState(data.nowWall.time);
  const [ref, setRef] = useState('');
  const [note, setNote] = useState('');
  return (
    <Confirm title={`Record the ${stage.label.toLowerCase()} for ${n.productName}`} confirmLabel="Record" onClose={onClose}
      onConfirm={() => act('recordSubmission', { notificationId: n.id, stage: stage.key, kind, date, time, ref, note })}>
      <RadioGroup name="kind" value={kind} onChange={(e) => setKind(e.target.value)} options={[
        { name: 'kind', value: 'submitted', label: 'Submitted on the SRP' },
        { name: 'kind', value: 'covered', label: 'Covered by another submission (the information was already provided)' },
      ]} />
      <DateTimeInput id="subat" label={kind === 'covered' ? 'Recorded at' : 'Submitted at'} date={date} time={time} onDate={setDate} onTime={setTime} timeZone={data.case.timeZone} required />
      <Stack space="space.050">
        <Label labelFor="ref">SRP reference</Label>
        <Textfield id="ref" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Optional: the reference the SRP shows" />
      </Stack>
      <Stack space="space.050">
        <Label labelFor="subnote">Note</Label>
        <TextArea id="subnote" value={note} onChange={(e) => setNote(e.target.value)} />
      </Stack>
    </Confirm>
  );
}

function FieldEditModal({ field, n, onClose, act }) {
  const [value, setValue] = useState(field.value);
  return (
    <Confirm title={field.label} confirmLabel="Save" onClose={onClose} onConfirm={() => act('saveField', { notificationId: n.id, fieldId: field.id, value })}>
      <TextArea value={value} onChange={(e) => setValue(e.target.value)} minimumRows={field.multiline ? 6 : 2} />
      <Muted>{`${value.length}${field.max ? ` of ${field.max}` : ''} characters. Your edit replaces the app draft and is labelled as yours; Revert brings the draft back.`}</Muted>
    </Confirm>
  );
}

function StageFields({ data, n, stage, act, onClose }) {
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);
  const load = useCallback(async () => {
    try {
      setDraft(await call('getDraft', { notificationId: n.id, stage: stage.key }));
    } catch (e) {
      setError(e.message);
    }
  }, [n.id, stage.key]);
  useEffect(() => {
    load();
  }, [load]);
  const save = async (name, payload) => {
    await act(name, payload);
    await load();
  };
  return (
    <Modal onClose={onClose} width="x-large">
      <ModalHeader><ModalTitle>{`${stage.label}: ${n.productName}`}</ModalTitle></ModalHeader>
      <ModalBody>
        <Stack space="space.200">
          <Text>{`SRP fields in the order of the SRP glossary (v1.7). Copy each value into the ENISA Single Reporting Platform, then record the submission. ${stage.dueAt ? `Due ${stage.dueText}.` : ''}`}</Text>
          <Link href={data.case.srpPortalUrl} openNewTab>Open the ENISA Single Reporting Platform</Link>
          <ErrorBox error={error} />
          {!draft ? <Loading label="Preparing the fields" /> : null}
          {draft && draft.missing.length ? (
            <SectionMessage appearance="warning" title={`${plural(draft.missing.length, 'required field')} still empty`}>
              <Text>{`${draft.missing.join(', ')}. Write them here, or ask the CRA Desk analyst in Rovo to draft them; drafts appear here labelled as agent drafts.`}</Text>
            </SectionMessage>
          ) : null}
          {draft ? draft.fields.map((f) => (
            <Box key={f.id} paddingBlockEnd="space.150">
              <Stack space="space.050">
                <Inline space="space.100" alignBlock="center">
                  <Text><Strong>{`${f.id}. ${f.label}`}</Strong></Text>
                  <Lozenge appearance={REQUIREMENT[f.requirement] || 'default'}>{f.requirement}</Lozenge>
                  {f.origin === 'agent' ? <Lozenge appearance="new">Agent draft</Lozenge> : f.origin === 'person' ? <Lozenge appearance="inprogress">Edited</Lozenge> : null}
                  {f.overLimit ? <Lozenge appearance="removed">Too long</Lozenge> : null}
                </Inline>
                {f.value ? <TextArea isReadOnly value={f.value} minimumRows={f.multiline ? 3 : 1} /> : <Muted>Empty</Muted>}
                <Inline spread="space-between" alignBlock="center">
                  <Inline space="space.050" alignBlock="center">
                    <Muted>{f.source}</Muted>
                    {f.editedBy ? <Muted>by</Muted> : null}
                    {f.editedBy ? <User accountId={f.editedBy} /> : null}
                    {f.max ? <Muted>{`· ${f.length} of ${f.max} characters`}</Muted> : null}
                  </Inline>
                  <ButtonGroup>
                    {f.note ? null : <Button spacing="compact" onClick={() => setEditing(f)}>Edit</Button>}
                    {f.origin !== 'app' ? <Button spacing="compact" appearance="subtle" onClick={() => save('revertField', { notificationId: n.id, fieldId: f.id })}>Revert</Button> : null}
                  </ButtonGroup>
                </Inline>
                {f.note ? <Muted>{f.note}</Muted> : null}
              </Stack>
            </Box>
          )) : null}
        </Stack>
        <ModalTransition>{editing ? <FieldEditModal field={editing} n={n} onClose={() => setEditing(null)} act={save} /> : null}</ModalTransition>
      </ModalBody>
      <ModalFooter><Button appearance="primary" onClick={onClose}>Close</Button></ModalFooter>
    </Modal>
  );
}

function NotificationCard({ data, n, open }) {
  const anySubmitted = n.stages.some((s) => s.submission);
  return (
    <Section title={`${n.typeLabel} · ${n.productName}`} actions={!anySubmitted ? <Button appearance="subtle" spacing="compact" onClick={() => open('withdraw', n)}>Withdraw</Button> : null}>
      <Muted>{`${n.article} · firmware ${n.versions.map((v) => v.version).join(', ')} · aware since ${n.awarenessText}`}</Muted>
      {n.stages.map((s) => {
        const st = STAGE_STATE[s.state] || STAGE_STATE.waiting;
        return (
          <Box key={s.key} paddingBlock="space.100">
            <Inline spread="space-between" alignBlock="start">
              <Stack space="space.050">
                <Inline space="space.100" alignBlock="center">
                  <Text><Strong>{s.label}</Strong></Text>
                  <Lozenge appearance={st.appearance} isBold={s.state === 'overdue'}>{st.label}</Lozenge>
                </Inline>
                {s.submission ? (
                  <Text size="small">{`${s.submission.kind === 'covered' ? 'Covered' : 'Submitted'} ${s.submissionText}${s.submission.ref ? ` · ref ${s.submission.ref}` : ''}${s.late ? ' · after the deadline' : ''}`}</Text>
                ) : s.dueAt ? (
                  <Text size="small">{`Due ${s.dueText} · ${s.left ? s.left.text : ''}`}</Text>
                ) : (
                  <Text size="small">{`Waiting for ${s.waitingFor}. ${WAITING_NEXT[n.type] || ''}`.trim()}</Text>
                )}
                <Muted>{s.rule}</Muted>
              </Stack>
              <ButtonGroup>
                <Button spacing="compact" onClick={() => open('fields', { n, stage: s })}>Prepare</Button>
                {!s.submission ? <Button spacing="compact" appearance={s.state === 'overdue' || s.state === 'open' ? 'primary' : 'default'} onClick={() => open('submission', { n, stage: s })}>Record</Button> : <Button spacing="compact" appearance="subtle" onClick={() => open('undoSubmission', { n, stage: s })}>Undo</Button>}
              </ButtonGroup>
            </Inline>
          </Box>
        );
      })}
    </Section>
  );
}

function NotificationsTab({ data, open }) {
  const c = data.case;
  return (
    <Stack space="space.200">
      {!c.notifications.length ? (
        <Stack space="space.100">
          <Text>No notification is open, so no CRA Article 14 clock is running on this case.</Text>
          <Muted>Record awareness when you know, with a reasonable degree of certainty, that the vulnerability is actively exploited in your product: for example a customer report of compromised devices. A vulnerability in a component is reportable when it is exploited in your product.</Muted>
        </Stack>
      ) : null}
      {c.notifications.map((n) => <NotificationCard key={n.id} data={data} n={n} open={open} />)}
      {!c.closedAt ? (
        <Inline>
          <Button appearance={c.notifications.length ? 'default' : c.evidence.length ? 'primary' : 'default'} onClick={() => open('awareness')}>{c.notifications.length ? 'Record awareness for another product' : 'Record awareness'}</Button>
        </Inline>
      ) : null}
    </Stack>
  );
}

/* --------------------------------------------------------------- evidence -- */

function EvidenceTab({ data, act, open }) {
  const c = data.case;
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const link = async (reportKey) => {
    setBusy(true);
    setError(null);
    try {
      await act('linkEvidence', { reportKey });
      setKey('');
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };
  return (
    <Stack space="space.200">
      {c.possibleEvidence.map((p) => (
        <SectionMessage key={p.issueKey} appearance="discovery" title={`${p.issueKey} may be evidence`}
          actions={[<SectionMessageAction key="l" onClick={() => link(p.issueKey)}>Link as evidence</SectionMessageAction>, <SectionMessageAction key="d" onClick={() => act('dismissSuggestion', { reportKey: p.issueKey })}>Dismiss</SectionMessageAction>]}>
          <Text>{`"${p.summary}": it ${(p.reasons || []).join('; ')}.`}</Text>
        </SectionMessage>
      ))}
      {c.evidence.length ? c.evidence.map((e) => (
        <Section key={e.issueKey}>
          <Text><Link href={`/browse/${e.issueKey}`}>{e.issueKey}</Link>{` ${e.summary}`}</Text>
          {e.excerpt ? <Text size="small">{`"${e.excerpt}"`}</Text> : null}
          <Muted>{`Reported ${fmt(e.reportedAt, c.timeZone)}${e.reporter ? ` by ${e.reporter.displayName}` : ''}`}</Muted>
          <Inline space="space.050" alignBlock="center"><Muted>Linked by</Muted><Who id={e.linkedBy} /></Inline>
        </Section>
      )) : <Text>No evidence linked yet.</Text>}
      <Stack space="space.050">
        <Label labelFor="reportKey">Link a report as evidence</Label>
        <Inline space="space.100" alignBlock="center">
          <Textfield id="reportKey" value={key} onChange={(e) => setKey(e.target.value.toUpperCase())} placeholder={`${data.projects.service}-12`} />
          <LoadingButton isLoading={busy} onClick={() => link(key)}>Link</LoadingButton>
        </Inline>
      </Stack>
      <ErrorBox error={error} />
    </Stack>
  );
}

/* ---------------------------------------------------------------- history -- */

function HistoryTab({ data }) {
  const c = data.case;
  return (
    <DynamicTable
      head={{ cells: [{ key: 'at', content: 'When', width: 22 }, { key: 'who', content: 'Who', width: 20 }, { key: 'what', content: 'What', width: 58 }] }}
      rows={c.trail.map((t, i) => ({
        key: `${t.at}-${i}`,
        cells: [
          { key: 'at', content: fmt(t.at, c.timeZone) },
          { key: 'who', content: t.by ? <User accountId={t.by} /> : <Text>{t.via || 'CRA Desk'}</Text> },
          { key: 'what', content: <Text size="small">{t.what}</Text> },
        ],
      }))}
      rowsPerPage={15}
    />
  );
}

/* ---------------------------------------------------------------- summary -- */

function Summary({ data, act, open, goTo }) {
  const c = data.case;
  const next = c.nextDeadline;
  const suggested = c.suggestedDecisions;
  return (
    <Stack space="space.150">
      <Inline space="space.100" alignBlock="center" shouldWrap>
        <StateLozenge state={c.state} />
        <Text>{c.suggestion.text}</Text>
      </Inline>
      {next ? (
        <SectionMessage appearance={next.state === 'overdue' ? 'error' : 'warning'} title={`${next.label} ${next.state === 'overdue' ? 'overdue' : 'due'}: ${next.left ? next.left.text : ''}`}
          actions={[<SectionMessageAction key="o" onClick={() => goTo(2)}>Open notifications</SectionMessageAction>]}>
          <Text>{`Due ${next.dueText}. Calculated from the awareness time recorded on this case.`}</Text>
        </SectionMessage>
      ) : null}
      {c.possibleEvidence.length && !next ? (
        <SectionMessage appearance="discovery" title={`New report ${c.possibleEvidence[0].issueKey} may be evidence`}
          actions={[<SectionMessageAction key="e" onClick={() => goTo(3)}>Review</SectionMessageAction>]}>
          <Text>{`"${c.possibleEvidence[0].summary}": it ${(c.possibleEvidence[0].reasons || []).join('; ')}.`}</Text>
        </SectionMessage>
      ) : null}
      {suggested.length && c.state === 'needs_assessment' ? (
        <SectionMessage appearance="information" title={`${plural(suggested.length, 'version')} to decide`}
          actions={[<SectionMessageAction key="c" onClick={() => open('confirmSuggestions')}>Review and confirm suggestions</SectionMessageAction>, <SectionMessageAction key="d" onClick={() => goTo(0)}>Decide per version</SectionMessageAction>]}>
          <Text>CRA Desk suggests a decision for each version from the version ranges and, for the Linux kernel, whether the vulnerable code is built into your firmware. Nothing is recorded until you confirm.</Text>
        </SectionMessage>
      ) : null}
      {!c.notifications.length && (c.state === 'affected' || c.state === 'fix_planned') ? (
        <SectionMessage appearance="information" title="Affected. No legal clock has started."
          actions={[
            <SectionMessageAction key="a" onClick={() => open('awareness')}>Record awareness of exploitation</SectionMessageAction>,
            ...(c.state === 'affected' ? [<SectionMessageAction key="f" onClick={() => goTo(1)}>Plan the fix</SectionMessageAction>] : []),
          ]}>
          <Text>Being on an exploited list does not start the Article 14 clocks. When you have a reasonable degree of certainty that it is exploited in your product (for example from a customer report), record when you became aware: the 24-hour, 72-hour and final-report deadlines are counted from that time.</Text>
        </SectionMessage>
      ) : null}
      {!c.notifications.length && c.state !== 'closed' && c.state !== 'affected' && c.state !== 'fix_planned' ? <Muted>No legal clock has started on this case.</Muted> : null}
    </Stack>
  );
}

/* -------------------------------------------------------------- the panel -- */

function CasePanel({ data, setData }) {
  const [modal, setModal] = useState(null);
  const [tab, setTab] = useState(0);
  const c = data.case;
  const act = async (name, payload) => {
    const r = await call(name, payload);
    if (r && r.mode) setData(r);
    return r;
  };
  const open = (kind, arg) => setModal({ kind, arg });
  const close = () => setModal(null);

  const suggestionLines = c.suggestedDecisions.map((d) => {
    const r = c.rows.find((x) => x.firmwareKey === d.firmwareKey);
    const j = d.justification ? data.justifications.find((x) => x.value === d.justification) : null;
    return `${r.product} ${r.version}: ${DECISION[d.status].label.toLowerCase()}${j ? ` (${j.label.toLowerCase()})` : ''}`;
  });

  return (
    <Stack space="space.200">
      <Summary data={data} act={act} open={open} goTo={setTab} />
      <Tabs id="cra-case" selected={tab} onChange={setTab}>
        <TabList>
          <Tab>Exposure</Tab>
          <Tab>Fix</Tab>
          <Tab>{`Notifications${c.notifications.length ? ` (${c.notifications.length})` : ''}`}</Tab>
          <Tab>{`Evidence${c.evidence.length + c.possibleEvidence.length ? ` (${c.evidence.length + c.possibleEvidence.length})` : ''}`}</Tab>
          <Tab>History</Tab>
        </TabList>
        <TabPanel><Box paddingBlock="space.150"><ExposureTab data={data} act={act} open={open} /></Box></TabPanel>
        <TabPanel><Box paddingBlock="space.150"><FixTab data={data} open={open} /></Box></TabPanel>
        <TabPanel><Box paddingBlock="space.150"><NotificationsTab data={data} open={open} /></Box></TabPanel>
        <TabPanel><Box paddingBlock="space.150"><EvidenceTab data={data} act={act} open={open} /></Box></TabPanel>
        <TabPanel><Box paddingBlock="space.150"><HistoryTab data={data} /></Box></TabPanel>
      </Tabs>
      <Inline spread="space-between" alignBlock="center">
        <Muted>{`${c.cveId}${c.euvdId ? ` · ${c.euvdId}` : ''} · listed by ${(c.signal.listedBy || []).join(' and ') || 'an exploited list'}${c.signal.dateAdded ? ` since ${c.signal.dateAdded}` : ''}`}</Muted>
        {c.closedAt ? <Button appearance="subtle" onClick={() => open('reopen')}>Reopen case</Button> : <Button appearance="subtle" onClick={() => open('close')}>Close case</Button>}
      </Inline>

      <ModalTransition>
        {modal && modal.kind === 'decide' ? <DecideModal data={data} preset={modal.arg} onClose={close} act={act} /> : null}
        {modal && modal.kind === 'confirmSuggestions' ? (
          <Confirm title="Confirm the suggested decisions" confirmLabel="Record these decisions" onClose={close}
            onConfirm={() => act('decide', { decisions: c.suggestedDecisions, note: 'Confirmed the CRA Desk suggestion.' })}>
            <Text>These decisions will be recorded in your name. You can undo each one.</Text>
            <Stack space="space.050">{suggestionLines.map((l) => <Text key={l}>{`• ${l}`}</Text>)}</Stack>
          </Confirm>
        ) : null}
        {modal && modal.kind === 'undoDecision' ? (
          <Confirm title="Undo this decision?" confirmLabel="Undo decision" appearance="warning" onClose={close} onConfirm={() => act('undoDecision', { firmwareKey: modal.arg.firmwareKey })}>
            <Text>{`${modal.arg.product} ${modal.arg.version} goes back to needing a decision. The history keeps a record of both.`}</Text>
          </Confirm>
        ) : null}
        {modal && modal.kind === 'planFix' ? <PlanFixModal data={data} item={modal.arg} onClose={close} act={act} /> : null}
        {modal && modal.kind === 'fixAvailable' ? <FixAvailableModal data={data} item={modal.arg} onClose={close} act={act} /> : null}
        {modal && modal.kind === 'undoFix' ? (
          <Confirm title="Undo fix available?" confirmLabel="Undo" appearance="warning" onClose={close} onConfirm={() => act('undoFix', { product: modal.arg.product })}>
            <Text>The final-report clock for this product goes back to waiting for a fix.</Text>
          </Confirm>
        ) : null}
        {modal && modal.kind === 'awareness' ? <AwarenessModal data={data} onClose={close} act={act} /> : null}
        {modal && modal.kind === 'submission' ? <SubmissionModal data={data} n={modal.arg.n} stage={modal.arg.stage} onClose={close} act={act} /> : null}
        {modal && modal.kind === 'undoSubmission' ? (
          <Confirm title={`Undo the ${modal.arg.stage.label.toLowerCase()} record?`} confirmLabel="Undo" appearance="warning" onClose={close} onConfirm={() => act('undoSubmission', { notificationId: modal.arg.n.id, stage: modal.arg.stage.key })}>
            <Text>Use this when the submission was recorded by mistake. It does not change anything on the SRP.</Text>
          </Confirm>
        ) : null}
        {modal && modal.kind === 'fields' ? <StageFields data={data} n={modal.arg.n} stage={modal.arg.stage} act={act} onClose={close} /> : null}
        {modal && modal.kind === 'withdraw' ? <WithdrawModal n={modal.arg} onClose={close} act={act} /> : null}
        {modal && modal.kind === 'close' ? <CloseModal onClose={close} act={act} /> : null}
        {modal && modal.kind === 'reopen' ? (
          <Confirm title="Reopen this case?" confirmLabel="Reopen" onClose={close} onConfirm={() => act('reopenCase', {})}>
            <Text>The case goes back to its open state. Its history is kept.</Text>
          </Confirm>
        ) : null}
      </ModalTransition>
    </Stack>
  );
}

function WithdrawModal({ n, onClose, act }) {
  const [reason, setReason] = useState('');
  return (
    <Confirm title={`Withdraw the notification for ${n.productName}?`} confirmLabel="Withdraw" appearance="danger" onClose={onClose} onConfirm={() => act('withdrawNotification', { notificationId: n.id, reason })}>
      <Text>Only when awareness was recorded by mistake. The clocks stop; the history keeps the record.</Text>
      <Stack space="space.050">
        <Label labelFor="reason">Reason<RequiredAsterisk /></Label>
        <TextArea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} />
      </Stack>
    </Confirm>
  );
}

function CloseModal({ onClose, act }) {
  const [note, setNote] = useState('');
  return (
    <Confirm title="Close this case?" confirmLabel="Close case" onClose={onClose} onConfirm={() => act('closeCase', { note })}>
      <Text>Closing keeps the full history. CRA Desk reopens nothing on its own; a later check updates the case if the data changes.</Text>
      <Stack space="space.050">
        <Label labelFor="closeNote">Note</Label>
        <TextArea id="closeNote" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional: why the case is closed" />
      </Stack>
    </Confirm>
  );
}

/* ----------------------------------------------------------- report view -- */

function ReportPanel({ data, setData }) {
  const r = data.report;
  const s = r.suggestion;
  const [caseChoice, setCaseChoice] = useState(null);
  const [error, setError] = useState(null);
  const act = async (name, payload) => {
    setError(null);
    try {
      const res = await call(name, payload);
      if (res && res.mode) setData(res);
    } catch (e) {
      setError(e.message);
    }
  };
  if (r.linkedCase) {
    return (
      <Stack space="space.100">
        <Text>Linked as evidence to the exposure case <Link href={`/browse/${r.linkedCase}`}>{r.linkedCase}</Link>.</Text>
        <Muted>Awareness and notifications are recorded on the case.</Muted>
      </Stack>
    );
  }
  return (
    <Stack space="space.150">
      {s && !r.dismissedAt ? (
        <SectionMessage appearance="discovery" title={`May be evidence for ${s.caseKey} (${s.cveId})`}
          actions={[<SectionMessageAction key="l" onClick={() => act('linkEvidence', { caseKey: s.caseKey })}>Link as evidence</SectionMessageAction>, <SectionMessageAction key="d" onClick={() => act('dismissSuggestion', {})}>Dismiss</SectionMessageAction>]}>
          <Text>{`This report ${(s.reasons || []).join('; ')}. Linking it records it on the case; it does not start any clock.`}</Text>
        </SectionMessage>
      ) : null}
      {data.openCases.length ? (
        <Stack space="space.050">
          <Label labelFor="caseChoice">Link to an exposure case</Label>
          <Inline space="space.100" alignBlock="center">
            <Select inputId="caseChoice" options={data.openCases.map((c) => ({ label: `${c.key} · ${c.title}`, value: c.key }))} value={caseChoice} onChange={setCaseChoice} placeholder="Choose a case" />
            <Button isDisabled={!caseChoice} onClick={() => act('linkEvidence', { caseKey: caseChoice.value })}>Link</Button>
          </Inline>
        </Stack>
      ) : null}
      <ErrorBox error={error} />
    </Stack>
  );
}

/* -------------------------------------------------------------------- app -- */

const App = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const load = useCallback(async () => {
    try {
      setData(await call('getCase'));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => {
    load();
    const sub = events.on('JIRA_ISSUE_CHANGED', () => load());
    return () => {
      Promise.resolve(sub).then((s) => s && s.unsubscribe && s.unsubscribe()).catch(() => {});
    };
  }, [load]);
  if (error) return <ErrorBox error={error} title="CRA Desk could not load this case" />;
  if (!data) return <Loading />;
  if (data.mode === 'case') return <CasePanel data={data} setData={setData} />;
  if (data.mode === 'report') return <ReportPanel data={data} setData={setData} />;
  return <Muted>{data.message || 'CRA Desk has nothing on this work item.'}</Muted>;
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
