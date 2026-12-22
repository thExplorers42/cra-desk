import React, { useCallback, useEffect, useMemo, useState } from 'react';
import ForgeReconcilerModule, {
  Box, Button, ButtonGroup, Checkbox, DatePicker, DynamicTable, EmptyState, Heading, Inline, Label, Link, LoadingButton, Lozenge, Modal, ModalBody,
  ModalFooter, ModalHeader, ModalTitle, ModalTransition, ProgressTracker, RadioGroup, RequiredAsterisk, SectionMessage, SectionMessageAction, Select, Stack, Strong,
  Tab, TabList, TabPanel, Tabs, Text, TextArea, Textfield, TimePicker, Tooltip, User, xcss,
} from '@forge/react';
import { events } from '@forge/bridge';
import { call, LicenceNotice, Section, Muted, Lines, Loading, ErrorBox, StateLozenge, FirmwareLozenge, Timeline, useTour, fmt, fmtDay, plural, DATE_PICKER_FORMAT, TIME_PICKER_FORMAT } from './common.jsx';
import { computeStages, wallClockToIso } from '../engine/deadlines.js';
import { planFixSummary } from '../engine/fixplan.js';
import { exposureLine, shortVerdict, sharedCodeReason, wholeSentences } from '../engine/exposureview.js';
import { caseSteps, exposureMap, lanesOf } from '../engine/progress.js';

const ForgeReconciler = ForgeReconcilerModule.default ?? ForgeReconcilerModule;

const DECISION = {
  affected: { label: 'Affected', appearance: 'removed' },
  not_affected: { label: 'Not affected', appearance: 'success' },
  under_investigation: { label: 'Under investigation', appearance: 'moved' },
};
const STAGE_STATE = {
  submitted: { label: 'Submitted', appearance: 'success' },
  covered: { label: 'Covered', appearance: 'success' },
  open: { label: 'Due', appearance: 'moved' },
  overdue: { label: 'Overdue', appearance: 'removed' },
  waiting: { label: 'Waiting', appearance: 'default' },
};
// What starts a waiting stage's clock, by notification type (the Record button beside it records the stage's own submission).
const WAITING_NEXT = {
  aev: 'Record it on the Fix tab, or release the fixed version in Jira.',
  si: 'Record its submission above.',
};
const REQUIREMENT = { Mandatory: 'removed', Required: 'moved', 'Required if available': 'default', Optional: 'default' };

const Who = ({ id }) => (id ? <User accountId={id} /> : <Text>Early Warning</Text>);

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

const STANDING = {
  affected: { label: 'Affected', background: 'color.background.danger' },
  in_range: { label: 'In range', background: 'color.background.danger' },
  likely_not: { label: 'Likely not affected', background: 'color.background.neutral' },
  not_affected: { label: 'Not affected', background: 'color.background.success' },
  clear: { label: 'Not affected', background: 'color.background.success' },
  unknown: { label: 'Check by hand', background: 'color.background.warning' },
};

/** Every product with its firmware versions side by side, coloured by how each stands on this case. */
function ExposureMap({ rows }) {
  const products = exposureMap(rows);
  const columns = Math.max(3, ...products.map((p) => p.versions.length));
  return (
    <Stack space="space.075">
      {products.map((p) => (
        <Inline key={p.product} space="space.100" alignBlock="center" grow="fill">
          <Box xcss={xcss({ width: '27%' })}><Text weight="medium">{p.product}</Text></Box>
          {p.versions.map((v) => (
            <Box key={v.key} xcss={xcss({ width: `${70 / columns}%`, paddingBlock: 'space.075', paddingInline: 'space.150', borderRadius: 'radius.medium', backgroundColor: v.shipped ? STANDING[v.standing].background : 'color.background.neutral.subtle', borderColor: 'color.border', borderStyle: 'dashed', borderWidth: v.shipped ? '0px' : '1px' })}>
              <Tooltip content={v.why}>
                <Lines space="space.0">
                  <Text><Strong>{v.version}</Strong></Text>
                  <Text size="small">{v.shipped ? STANDING[v.standing].label : 'Not shipped yet'}</Text>
                </Lines>
              </Tooltip>
            </Box>
          ))}
          {Array.from({ length: columns - p.versions.length }, (_, i) => <Box key={`empty-${i}`} xcss={xcss({ width: `${70 / columns}%` })} />)}
        </Inline>
      ))}
    </Stack>
  );
}

function ExposureTab({ data, act, open }) {
  const c = data.case;
  const shared = sharedCodeReason(c.rows);
  // The map shows every version; the table lists only those a person decides.
  const rows = c.rows.filter((r) => r.needsDecision || r.decision).map((r) => ({
    key: r.firmwareKey,
    cells: [
      {
        key: 'fw',
        content: (
          <Lines space="space.025">
            <Text><Strong>{`${r.product} ${r.version}`}</Strong></Text>
            <Muted>{`${r.component.name} ${r.component.version || ''}`}</Muted>
          </Lines>
        ),
      },
      {
        key: 'why',
        content: (
          <Lines space="space.025">
            <Tooltip content={r.verdict.explanation}><Text>{shortVerdict(r)}</Text></Tooltip>
            {!shared && r.exposure && r.exposure.reasons && r.exposure.reasons.length ? <Muted>{r.exposure.reasons[0]}</Muted> : null}
          </Lines>
        ),
      },
      {
        key: 'decision',
        content: r.decision ? (
          <Lines>
            <Lozenge appearance={DECISION[r.decision.status].appearance}>{r.decision.statusLabel}</Lozenge>
            {r.decision.justificationLabel ? <Text size="small">{r.decision.justificationLabel}</Text> : null}
            <Who id={r.decision.by} />
            {r.decision.source && r.decision.source !== 'person' ? <Muted>{`via ${r.decision.source}`}</Muted> : null}
            {r.coveredBy ? <Muted>Already reported</Muted> : null}
          </Lines>
        ) : r.suggestion && DECISION[r.suggestion.status] ? (
          <Tooltip content={r.suggestion.text}><Text>{`Suggested: ${DECISION[r.suggestion.status].label.toLowerCase()}`}</Text></Tooltip>
        ) : <Text>Needs a decision</Text>,
      },
      {
        key: 'action',
        content: !r.decision ? (
          <Button spacing="compact" onClick={() => open('decide', { keys: [r.firmwareKey], status: r.suggestion && r.suggestion.status ? r.suggestion.status : 'affected' })}>Decide</Button>
        ) : r.coveredBy ? null : <Button spacing="compact" onClick={() => open('undoDecision', r)}>Undo</Button>,
      },
    ],
  }));
  return (
    <Stack space="space.200">
      <Lines>
        <Heading as="h3" size="small">{exposureLine(c.rows)}</Heading>
        {shared ? <Text>{`Vulnerable code: ${shared}`}</Text> : null}
      </Lines>
      <ExposureMap rows={c.rows} />
      {rows.length ? (
        <DynamicTable
          head={{ cells: [{ key: 'fw', content: 'Firmware', width: 30 }, { key: 'why', content: 'Finding', width: 28 }, { key: 'decision', content: 'Decision', width: 28 }, { key: 'action', content: '', width: 14 }] }}
          rows={rows}
        />
      ) : null}
      <Muted>{`Sources: ${c.sources && c.sources.cna ? `CVE record of ${c.sources.cnaName}` : 'CVE record'} and NVD, analysed ${fmt(c.analysedAt, c.timeZone)}.`}</Muted>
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
      <Text>{`Creates a linked task in ${data.projects.firmware} with the fix version "${item.product} ${version || '…'}". Releasing that version records the fix as available.`}</Text>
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
      <Text>The final report on an actively exploited vulnerability is due 14 days after this time.</Text>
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
  if (!c.fixes.length) return <EmptyState header="Nothing to fix" description="No shipped version is affected." />;
  return (
    <Stack space="space.200">
      {c.fixes.map((f) => (
        <Section key={f.product} title={f.product}>
          <Text>{`Affected: ${f.affectedVersions.join(', ')}.${f.fixedIn.length ? ` Fixed upstream in ${f.componentLabel} ${f.fixedIn.join(' and ')}.` : ''}`}</Text>
          {f.candidate ? (
            <SectionMessage appearance={f.candidate.firmwareStatus === 'in_development' ? 'information' : 'success'} title={`${f.product} ${f.candidate.version} already contains the fix`}>
              <Text>{`${f.candidate.statusLabel}. ${f.candidate.why.charAt(0).toUpperCase()}${f.candidate.why.slice(1)}`}</Text>
            </SectionMessage>
          ) : null}
          {f.fix ? (
            <Lines>
              {f.fix.taskKey ? <Text>Fix task <Link href={`/browse/${f.fix.taskKey}`}>{f.fix.taskKey}</Link>{`, fix version "${f.fix.versionName}".`}</Text> : null}
              {f.fix.availableAt ? <Text><Strong>{`Fix available since ${fmt(f.fix.availableAt, c.timeZone)}`}</Strong>{` (firmware ${f.fix.firmwareVersion}).`}</Text> : <Text>Not released yet.</Text>}
            </Lines>
          ) : null}
          <Inline><ButtonGroup>
            {!f.fix || !f.fix.taskKey ? <Button onClick={() => open('planFix', f)}>Plan the fix</Button> : null}
            {!f.fix || !f.fix.availableAt ? <Button onClick={() => open('fixAvailable', f)}>Record fix available</Button> : <Button onClick={() => open('undoFix', f)}>Undo fix available</Button>}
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
      <Text>When did you become reasonably certain that this is exploited in your product? An entry on an exploited list alone is not awareness.</Text>
      <RadioGroup name="type" value={type} onChange={(e) => setType(e.target.value)} options={data.notificationTypes.map((t) => ({ name: 'type', value: t.key, label: `${t.label} (${t.article})` }))} />
      <DateTimeInput id="aware" label="Aware since" date={date} time={time} onDate={setDate} onTime={setTime} timeZone={c.timeZone} required />
      <Stack space="space.050">
        <Text><Strong>Products</Strong><RequiredAsterisk /></Text>
        {choices.map((p) => <Checkbox key={p} value={p} label={taken.has(p) ? `${p} (clocks already running)` : p} isChecked={chosen.has(p) && !taken.has(p)} isDisabled={taken.has(p)} onChange={() => toggle(p)} />)}
        <Muted>{`One notification per product.${named.length && named.length < free.length ? ` Preselected: ${named.join(', ')}, named in the linked evidence.` : ''}`}</Muted>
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
        <SectionMessage appearance="warning" title="Deadlines">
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
    <Confirm title={`Record the ${stage.label.toLowerCase()} for ${n.productName}`} confirmLabel="Record submission" onClose={onClose}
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
      <Muted>{`${value.length}${field.max ? ` of ${field.max}` : ''} characters`}</Muted>
    </Confirm>
  );
}

function StageFields({ data, n, stage, act, onClose, onRecord }) {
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
          <Text>{`Copy each value into the ENISA Single Reporting Platform (SRP), then record the submission.${stage.dueAt ? ` Due ${stage.dueText}.` : ''}`}</Text>
          <Link href={data.case.srpPortalUrl} openNewTab>Open the SRP</Link>
          <ErrorBox error={error} />
          {!draft ? <Loading label="Preparing the fields" /> : null}
          {draft && draft.missing.length ? (
            <SectionMessage appearance="warning" title={`${plural(draft.missing.length, 'required field')} still empty`}>
              <Text>{`${draft.missing.join(', ')}. Write them here, or ask the Early Warning analyst in Rovo for a draft.`}</Text>
            </SectionMessage>
          ) : null}
          {draft ? draft.fields.map((f) => (
            <Box key={f.id} paddingBlockEnd="space.150">
              <Stack space="space.050">
                <Inline space="space.100" alignBlock="center">
                  <Text><Strong>{f.label}</Strong></Text>
                  <Lozenge appearance={REQUIREMENT[f.requirement] || 'default'}>{f.requirement}</Lozenge>
                  {f.origin === 'agent' ? <Lozenge appearance="new">Agent draft</Lozenge> : f.origin === 'person' ? <Lozenge appearance="inprogress">Edited</Lozenge> : null}
                  {f.overLimit ? <Lozenge appearance="removed">Too long</Lozenge> : null}
                </Inline>
                {f.value ? <TextArea isReadOnly value={f.value} minimumRows={f.multiline ? 3 : 1} /> : <Muted>Empty</Muted>}
                <Inline spread="space-between" alignBlock="center">
                  <Inline space="space.050" alignBlock="center">
                    <Muted>{[f.source, f.max ? `${f.length} of ${f.max} characters` : null, f.editedBy ? 'saved by' : null].filter(Boolean).join(' · ')}</Muted>
                    {f.editedBy ? <User accountId={f.editedBy} /> : null}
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
      <ModalFooter>
        <ButtonGroup>
          <Button appearance="subtle" onClick={onClose}>Close</Button>
          {stage.submission ? null : <Button appearance="primary" onClick={onRecord}>Record submission</Button>}
        </ButtonGroup>
      </ModalFooter>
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
                  <Tooltip content={s.rule}><Text><Strong>{s.label}</Strong></Text></Tooltip>
                  <Lozenge appearance={st.appearance} isBold={s.state === 'overdue'}>{st.label}</Lozenge>
                </Inline>
                {s.submission ? (
                  <Text size="small">{`${s.submission.kind === 'covered' ? 'Covered' : 'Submitted'} ${s.submissionText}${s.submission.ref ? ` · ref ${s.submission.ref}` : ''}${s.late ? ' · after the deadline' : ''}`}</Text>
                ) : s.dueAt ? (
                  <Text size="small">{`Due ${s.dueText} · ${s.left ? s.left.text : ''}`}</Text>
                ) : (
                  <Text size="small">{`Waiting for ${s.waitingFor}. ${WAITING_NEXT[n.type] || ''}`.trim()}</Text>
                )}
              </Stack>
              <ButtonGroup>
                <Button spacing="compact" onClick={() => open('fields', { n, stage: s })}>Prepare</Button>
                {!s.submission ? <Button spacing="compact" onClick={() => open('submission', { n, stage: s })}>Record submission</Button> : <Button spacing="compact" onClick={() => open('undoSubmission', { n, stage: s })}>Undo</Button>}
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
        <EmptyState header="No clock is running" description="Record awareness when you are reasonably certain the vulnerability is exploited in your product. Deadlines run from that time."
          primaryAction={c.closedAt ? undefined : <Button onClick={() => open('awareness')}>Record awareness</Button>} />
      ) : null}
      {c.notifications.map((n) => <NotificationCard key={n.id} data={data} n={n} open={open} />)}
      {c.notifications.length && !c.closedAt ? (
        <Inline>
          <Button onClick={() => open('awareness')}>Record awareness for another product</Button>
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
          {e.excerpt ? <Text size="small">{`"${wholeSentences(e.excerpt)}"`}</Text> : null}
          <Muted>{`Reported ${fmt(e.reportedAt, c.timeZone)}${e.reporter ? ` by ${e.reporter.displayName}` : ''}`}</Muted>
          <Inline space="space.050" alignBlock="center"><Muted>Linked by</Muted><Who id={e.linkedBy} /></Inline>
          <Inline space="space.100" alignBlock="center">
            <Button spacing="compact" onClick={() => open('reply', e.issueKey)}>{(e.replies || []).length ? 'Send an update' : 'Answer the customer'}</Button>
            {(e.replies || []).length ? <Muted>{`Answered ${fmt(e.replies[e.replies.length - 1].at, c.timeZone)}`}</Muted> : null}
          </Inline>
        </Section>
      )) : <EmptyState header="No evidence yet" description="Customer reports that match this case are suggested here." />}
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

/** The answer to the customer: drafted from the case, edited and sent by a person. */
function ReplyModal({ reportKey, act, onClose }) {
  const [draft, setDraft] = useState(null);
  const [text, setText] = useState('');
  const [error, setError] = useState(null);
  useEffect(() => {
    call('getReply', { reportKey }).then((d) => {
      setDraft(d);
      setText(d.text || '');
    }).catch((e) => setError(e.message));
  }, [reportKey]);
  if (!draft) {
    return (
      <Modal onClose={onClose} width="medium">
        <ModalHeader><ModalTitle>Answer the customer</ModalTitle></ModalHeader>
        <ModalBody>{error ? <ErrorBox error={error} /> : <Loading label="Drafting the reply from the case" />}</ModalBody>
        <ModalFooter><Button appearance="subtle" onClick={onClose}>Close</Button></ModalFooter>
      </Modal>
    );
  }
  return (
    <Confirm title="Answer the customer" confirmLabel="Send to customer" onClose={onClose} onConfirm={() => act('sendReply', { reportKey, text })}>
      <Text>{`Goes to ${draft.to || 'the reporter'} as a public reply on ${draft.reportKey || reportKey}. Check it first: a sent reply cannot be taken back.`}</Text>
      {(draft.toCheck || []).length ? <SectionMessage appearance="warning" title="Before you send"><Stack space="space.050">{draft.toCheck.map((x) => <Text key={x}>{x}</Text>)}</Stack></SectionMessage> : null}
      <Stack space="space.050">
        <Label labelFor="reply">Reply<RequiredAsterisk /></Label>
        <TextArea id="reply" value={text} onChange={(e) => setText(e.target.value)} minimumRows={12} />
        <Muted>{`From this case: ${(draft.basis || []).join(' · ')}`}</Muted>
      </Stack>
    </Confirm>
  );
}

/* ---------------------------------------------------------------- history -- */

function HistoryTab({ data }) {
  const c = data.case;
  return (
    <DynamicTable
      head={{ cells: [{ key: 'at', content: 'When', width: 31 }, { key: 'who', content: 'Who', width: 21 }, { key: 'what', content: 'What', width: 48 }] }}
      rows={c.trail.map((t, i) => ({
        key: `${t.at}-${i}`,
        cells: [
          { key: 'at', content: fmt(t.at, c.timeZone) },
          { key: 'who', content: t.by ? <User accountId={t.by} /> : <Text>{t.via || 'Early Warning'}</Text> },
          { key: 'what', content: <Text size="small">{t.what}</Text> },
        ],
      }))}
      rowsPerPage={15}
    />
  );
}

/* ---------------------------------------------------------------- summary -- */

/** The one thing to do next on this case: {tone, title, text, primary, others}. */
function nextStep(data, open, goTo) {
  const c = data.case;
  const action = (label, onClick) => ({ label, onClick });
  const awareness = action('Record awareness', () => open('awareness'));
  if (c.state === 'closed') return null;
  if (c.nextDeadline) {
    const next = c.nextDeadline;
    const n = c.notifications.find((x) => x.id === next.notificationId);
    const stage = n && n.stages.find((s) => s.key === next.stage);
    return {
      tone: next.state === 'overdue' ? 'danger' : 'warning',
      title: `${next.label.replace('Vulnerability notification', 'Notification')}: ${next.left ? next.left.text : 'due'}`,
      text: `${n ? `${n.productName} · ` : ''}Due ${next.dueText.replace(/ \(.*\)$/, '')}`,
      primary: stage ? action('Prepare', () => open('fields', { n, stage })) : action('Open notifications', () => goTo(2)),
      others: stage ? [action('Record submission', () => open('submission', { n, stage }))] : [],
    };
  }
  if (c.notifications.length) {
    const waiting = c.notifications.some((n) => n.stages.some((s) => s.state === 'waiting'));
    return waiting
      ? { tone: 'info', title: 'The final report waits for the fix', text: 'It is due 14 days after the fixed version is released.', primary: action('Go to fix', () => goTo(1)), others: [] }
      : { tone: 'success', title: 'Every notification is submitted', text: 'The case can be closed.', primary: action('Close case', () => open('close')), others: [] };
  }
  if (c.state === 'needs_assessment') {
    const suggested = c.suggestedDecisions;
    if (!suggested.length) {
      return { tone: 'info', title: 'Decide each version', text: 'Record whether each firmware version is affected.', primary: action('Decide per version', () => goTo(0)), others: [] };
    }
    const affected = suggested.filter((d) => d.status === 'affected').length;
    const parts = [affected && `${affected} affected`, suggested.length - affected && `${suggested.length - affected} not affected`].filter(Boolean).join(', ');
    return { tone: 'info', title: `${plural(suggested.length, 'version')} to decide`, text: `Suggested: ${parts}. Nothing is recorded until you confirm.`, primary: action('Review and confirm', () => open('confirmSuggestions')), others: [action('Decide per version', () => goTo(0))] };
  }
  if (c.state === 'not_affected') return { tone: 'success', title: 'Not affected', text: 'Every shipped version is decided. The case can be closed.', primary: action('Close case', () => open('close')), others: [] };
  const plan = c.state === 'affected' ? action('Plan the fix', () => goTo(1)) : action('Go to fix', () => goTo(1));
  return c.evidence.length
    ? { tone: 'warning', title: 'Is it exploited in your product?', text: `${c.evidence.map((e) => e.issueKey).join(', ')} is linked as evidence. Recording awareness starts the 24-hour and 72-hour clocks.`, primary: awareness, others: [plan] }
    : { tone: 'info', title: c.state === 'affected' ? 'Plan the fix' : 'Fix planned', text: 'No clock is running. If it is exploited in your product, record awareness to start the clocks.', primary: plan, others: [awareness] };
}

const NEXT_TONE = { info: 'color.background.information', warning: 'color.background.warning', danger: 'color.background.danger', success: 'color.background.success' };

function NextStep({ step }) {
  return (
    <Box xcss={xcss({ padding: 'space.200', borderRadius: 'radius.large', backgroundColor: NEXT_TONE[step.tone] })}>
      <Inline spread="space-between" alignBlock="center" space="space.200">
        <Lines>
          <Heading as="h3" size="medium">{step.title}</Heading>
          <Text>{step.text}</Text>
        </Lines>
        <ButtonGroup>
          {step.others.map((a) => <Button key={a.label} onClick={a.onClick}>{a.label}</Button>)}
          <Button appearance="primary" onClick={step.primary.onClick}>{step.primary.label}</Button>
        </ButtonGroup>
      </Inline>
    </Box>
  );
}

const tabBody = xcss({ width: '100%', paddingBlock: 'space.150' });
const TOUR = [
  { title: 'Where this case stands', text: 'The steps show how far the case is. The coloured card holds the next action.', tab: 0 },
  { title: 'Which firmware is hit', text: 'Red versions are in range and grey ones are likely not affected. Early Warning suggests each decision; you confirm or change it.', tab: 0 },
  { title: 'Plan and release the fix', text: 'Create a fix task here. Releasing its version in Jira records the fix.', tab: 1 },
  { title: 'Meet the deadlines', text: 'Record awareness to start the Article 14 clocks. Early Warning prepares each notification; you submit it to ENISA and record the reference.', tab: 2 },
];

function Summary({ data, act, open, goTo, tour }) {
  const c = data.case;
  const step = nextStep(data, open, goTo);
  const lanes = c.closedAt ? [] : lanesOf(data.issue && data.issue.key, c.notifications);
  const openDeadline = ({ notificationId, stage: key }) => {
    const n = c.notifications.find((x) => x.id === notificationId);
    const stage = n && n.stages.find((s) => s.key === key);
    if (stage) open('fields', { n, stage });
  };
  return (
    <Stack space="space.200">
      <Inline spread="space-between" alignBlock="center" space="space.100">
        <Inline space="space.100" alignBlock="center" shouldWrap>
          <StateLozenge state={c.state} />
          <Text>{c.state === 'closed' ? 'This case is closed.' : c.state === 'not_affected' ? 'No shipped version is affected.' : c.suggestion.text}</Text>
        </Inline>
        {tour.button}
      </Inline>
      {tour.card}
      <ProgressTracker label="Case progress" spacing="cosy" items={caseSteps(c).map((s) => ({ id: s.id, label: s.label, status: s.status, percentageComplete: s.status === 'visited' ? 100 : 0, onClick: () => goTo(s.tab) }))} />
      {step ? <NextStep step={step} /> : null}
      {lanes.length ? <Timeline lanes={lanes} timeZone={c.timeZone} now={data.now} onOpen={openDeadline} /> : null}
      {c.possibleEvidence.length ? (
        <SectionMessage appearance="discovery" title={`${c.possibleEvidence[0].issueKey} may be evidence`}
          actions={[<SectionMessageAction key="l" onClick={() => act('linkEvidence', { reportKey: c.possibleEvidence[0].issueKey })}>Link as evidence</SectionMessageAction>, <SectionMessageAction key="e" onClick={() => goTo(3)}>Review</SectionMessageAction>]}>
          <Text>{`"${c.possibleEvidence[0].summary}"`}</Text>
        </SectionMessage>
      ) : null}
    </Stack>
  );
}

/* -------------------------------------------------------------- the panel -- */

function CasePanel({ data, setData }) {
  const [modal, setModal] = useState(null);
  const [tab, setTab] = useState(0);
  const tour = useTour('panel', TOUR, setTab);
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
      <Summary data={data} act={act} open={open} goTo={setTab} tour={tour} />
      <Tabs id="cra-case" selected={tab} onChange={setTab}>
        <TabList>
          <Tab>Exposure</Tab>
          <Tab>Fix</Tab>
          <Tab>{`Notifications${c.notifications.length ? ` (${c.notifications.length})` : ''}`}</Tab>
          <Tab>{`Evidence${c.evidence.length + c.possibleEvidence.length ? ` (${c.evidence.length + c.possibleEvidence.length})` : ''}`}</Tab>
          <Tab>History</Tab>
        </TabList>
        <TabPanel><Box xcss={tabBody}><ExposureTab data={data} act={act} open={open} /></Box></TabPanel>
        <TabPanel><Box xcss={tabBody}><FixTab data={data} open={open} /></Box></TabPanel>
        <TabPanel><Box xcss={tabBody}><NotificationsTab data={data} open={open} /></Box></TabPanel>
        <TabPanel><Box xcss={tabBody}><EvidenceTab data={data} act={act} open={open} /></Box></TabPanel>
        <TabPanel><Box xcss={tabBody}><HistoryTab data={data} /></Box></TabPanel>
      </Tabs>
      <Inline spread="space-between" alignBlock="center">
        <Muted>{`${c.cveId}${c.euvdId ? ` · ${c.euvdId}` : ''} · listed by ${(c.signal.listedBy || []).join(' and ') || 'an exploited list'}${c.signal.dateAdded ? ` since ${fmtDay(c.signal.dateAdded)}` : ''}`}</Muted>
        {c.closedAt ? <Button appearance="subtle" onClick={() => open('reopen')}>Reopen case</Button> : <Button appearance="subtle" onClick={() => open('close')}>Close case</Button>}
      </Inline>

      <ModalTransition>
        {modal && modal.kind === 'decide' ? <DecideModal data={data} preset={modal.arg} onClose={close} act={act} /> : null}
        {modal && modal.kind === 'confirmSuggestions' ? (
          <Confirm title="Confirm the suggested decisions" confirmLabel="Record these decisions" onClose={close}
            onConfirm={() => act('decide', { decisions: c.suggestedDecisions, note: 'Confirmed the Early Warning suggestion.' })}>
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
        {modal && modal.kind === 'fields' ? <StageFields data={data} n={modal.arg.n} stage={modal.arg.stage} act={act} onClose={close} onRecord={() => open('submission', modal.arg)} /> : null}
        {modal && modal.kind === 'withdraw' ? <WithdrawModal n={modal.arg} onClose={close} act={act} /> : null}
        {modal && modal.kind === 'reply' ? <ReplyModal reportKey={modal.arg} onClose={close} act={act} /> : null}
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
      <Text>The history is kept, and you can reopen the case.</Text>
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
  const [replying, setReplying] = useState(false);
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
        <Inline space="space.100" alignBlock="center">
          <Button appearance={(r.replies || []).length ? 'default' : 'primary'} onClick={() => setReplying(true)}>{(r.replies || []).length ? 'Send an update' : 'Answer the customer'}</Button>
          {(r.replies || []).length ? <Muted>{`Answered ${fmt(r.replies[r.replies.length - 1].at, data.timeZone)}`}</Muted> : null}
        </Inline>
        <ModalTransition>
          {replying ? <ReplyModal reportKey={data.issue.key} onClose={() => setReplying(false)} act={async (name, payload) => setData(await call(name, payload))} /> : null}
        </ModalTransition>
      </Stack>
    );
  }
  return (
    <Stack space="space.150">
      {s && !r.dismissedAt ? (
        <SectionMessage appearance="discovery" title={`May be evidence for ${s.caseKey} (${s.cveId})`}
          actions={[<SectionMessageAction key="l" onClick={() => act('linkEvidence', { caseKey: s.caseKey })}>Link as evidence</SectionMessageAction>, <SectionMessageAction key="d" onClick={() => act('dismissSuggestion', {})}>Dismiss</SectionMessageAction>]}>
          <Text>{`This report ${(s.reasons || []).join('; ')}. Linking it does not start a clock.`}</Text>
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
  if (error) return <ErrorBox error={error} title="Early Warning could not load this case" onRetry={load} />;
  if (!data) return <Loading />;
  if (data.mode === 'case') return <CasePanel data={data} setData={setData} />;
  if (data.mode === 'report') return <ReportPanel data={data} setData={setData} />;
  return <Muted>{data.message || 'Early Warning has nothing on this work item.'}</Muted>;
};

ForgeReconciler.render(
  <React.StrictMode>
    <LicenceNotice />
    <App />
  </React.StrictMode>,
);
