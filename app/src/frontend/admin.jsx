import React, { useCallback, useEffect, useRef, useState } from 'react';
import ForgeReconcilerModule, {
  Box, Button, ButtonGroup, DatePicker, DynamicTable, EmptyState, FilePicker, Inline, Label, Link, List, ListItem, LoadingButton, Lozenge,
  Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle, ModalTransition, SectionMessage, Select, Stack, Strong, Tab, TabList, TabPanel, Tabs, Text,
  Textfield, UserPicker, RequiredAsterisk,
} from '@forge/react';
import { call, Section, Muted, Loading, ErrorBox, JobProgress, waitForJob, FirmwareLozenge, fileText, fmt, fmtDay, ago, plural, DATE_PICKER_FORMAT } from './common.jsx';
import { parseSbom } from '../engine/sbom.js';

// @forge/react is CommonJS; this works whichever way the bundler resolves the default import.
const ForgeReconciler = ForgeReconcilerModule.default ?? ForgeReconcilerModule;

const TIME_ZONES = [
  'Europe/Amsterdam', 'Europe/Athens', 'Europe/Berlin', 'Europe/Bratislava', 'Europe/Brussels', 'Europe/Bucharest', 'Europe/Budapest',
  'Europe/Copenhagen', 'Europe/Dublin', 'Europe/Helsinki', 'Europe/Lisbon', 'Europe/Ljubljana', 'Europe/Luxembourg', 'Europe/Madrid',
  'Europe/Malta', 'Asia/Nicosia', 'Europe/Paris', 'Europe/Prague', 'Europe/Riga', 'Europe/Rome', 'Europe/Sofia', 'Europe/Stockholm',
  'Europe/Tallinn', 'Europe/Vienna', 'Europe/Vilnius', 'Europe/Warsaw', 'Europe/Zagreb', 'UTC',
].map((z) => ({ label: z.replace('_', ' '), value: z }));

const STATUS_OPTIONS = [
  { label: 'On the market', value: 'on_market' },
  { label: 'In development', value: 'in_development' },
  { label: 'Support ended', value: 'end_of_support' },
];

const PRODUCT_TYPES = ['Default', 'Important', 'Critical'].map((t) => ({ label: t, value: t }));

const running = (job) => job && (job.state === 'queued' || job.state === 'running');

/* ------------------------------------------------------------------ setup -- */

function SetupCard({ busy, onStart }) {
  const [serviceKey, setServiceKey] = useState('CRA');
  const [firmwareKey, setFirmwareKey] = useState('CRA2');
  return (
    <Section title="Set up CRA Desk">
      <Text>Setup creates what CRA Desk works in. It takes about a minute and can be run again safely: every step checks what already exists.</Text>
      <List type="unordered">
        <ListItem><Text><Strong>Service project</Strong> "CRA vulnerability desk": exposure cases, customer and researcher reports, and the CRA overview page in its queues.</Text></ListItem>
        <ListItem><Text><Strong>Software project</Strong> "CRA firmware releases": fix tasks and firmware versions. Releasing a version records that a fix is available.</Text></ListItem>
        <ListItem><Text><Strong>Assets schema</Strong> "CRA Desk products": products, firmware versions and the components from their SBOMs.</Text></ListItem>
        <ListItem><Text>Two read-only fields, <Strong>CRA status</Strong> and <Strong>CRA next deadline</Strong>, for queues and JQL.</Text></ListItem>
      </List>
      <Muted>You become the primary SRP representative and the project lead. Nothing else on the site is changed.</Muted>
      <Inline space="space.200">
        <Stack space="space.050">
          <Label labelFor="serviceKey">Service project key</Label>
          <Textfield id="serviceKey" value={serviceKey} onChange={(e) => setServiceKey(e.target.value.toUpperCase())} />
        </Stack>
        <Stack space="space.050">
          <Label labelFor="firmwareKey">Firmware project key</Label>
          <Textfield id="firmwareKey" value={firmwareKey} onChange={(e) => setFirmwareKey(e.target.value.toUpperCase())} />
        </Stack>
      </Inline>
      <Inline>
        <LoadingButton appearance="primary" isLoading={busy} onClick={() => onStart('setup', { serviceKey, firmwareKey })}>Set up CRA Desk</LoadingButton>
      </Inline>
    </Section>
  );
}

/* --------------------------------------------------------------- overview -- */

function OverviewTab({ status, busy, onStart, goTo }) {
  const last = status.lastRuns[0];
  const tz = (status.organisation && status.organisation.timeZone) || 'UTC';
  const service = status.projects && status.projects.service;
  const onMarket = status.firmware.filter((f) => f.status === 'on_market' || f.status === 'end_of_support').length;
  return (
    <Stack space="space.200">
      {!status.firmware.length ? (
        <SectionMessage appearance="discovery" title="Add your product line">
          <Stack space="space.100">
            <Text>CRA Desk checks exploited vulnerabilities against the SBOMs of the firmware you ship. Start with the demo product line (3 products, 7 firmware versions built from real OpenWrt SBOMs), or add your own firmware version.</Text>
            <ButtonGroup>
              <LoadingButton appearance="primary" isLoading={busy} onClick={() => onStart('demo')}>Load demo product line</LoadingButton>
              <Button onClick={() => goTo(1)}>Add a firmware version</Button>
            </ButtonGroup>
          </Stack>
        </SectionMessage>
      ) : null}

      <Section title="Checks" actions={<LoadingButton isLoading={busy} isDisabled={!status.firmware.length} onClick={() => onStart('check')}>Check now</LoadingButton>}>
        {last ? (
          <Stack space="space.100">
            <Text>
              <Strong>{`Last check ${ago(last.at)}`}</Strong>
              {` (${fmt(last.at, tz)}, ${last.trigger}). `}
              {`${last.exploited.toLocaleString('en')} exploited CVEs read; ${plural(last.candidates, 'CVE')} added since ${fmtDay(last.since)}; `}
              {`${plural((last.touching || []).length, 'case')} for firmware you ship (${plural((last.created || []).length, 'new case')}, ${(last.updated || []).length} updated).`}
            </Text>
            {last.errors && last.errors.length ? <Muted>{`${plural(last.errors.length, 'warning')}: ${last.errors.slice(0, 2).join(' · ')}`}</Muted> : null}
          </Stack>
        ) : (
          <Text>No check has run yet.</Text>
        )}
        <Muted>The check runs every night, and right after firmware is added. It reads the EUVD exploited list and the CISA KEV catalog, and opens an exposure case only when an exploited vulnerability touches firmware you ship. No legal clock starts until a person records awareness.</Muted>
      </Section>

      <Section title="Where things are">
        <List type="unordered">
          {service ? (
            <ListItem><Text>Exposure cases: <Link href={`/jira/servicedesk/projects/${service.key}/queues`}>{`${service.name} (${service.key})`}</Link>. Open <Strong>CRA overview</Strong> under Queues › Apps for what is due next.</Text></ListItem>
          ) : null}
          {status.projects && status.projects.firmware ? (
            <ListItem><Text>Fix tasks and firmware releases: <Link href={`/browse/${status.projects.firmware.key}`}>{`${status.projects.firmware.name} (${status.projects.firmware.key})`}</Link></Text></ListItem>
          ) : null}
          {status.assets ? (
            <ListItem><Text>Products and SBOM components: <Link href={`/jira/assets/object-schema/${status.assets.schemaId}`}>{`Assets › CRA Desk products (${status.assets.schemaKey})`}</Link></Text></ListItem>
          ) : null}
          <ListItem><Text>{`${plural(status.firmware.length, 'firmware version')} on record, ${onMarket} shipped.`}</Text></ListItem>
          {service ? (
            <ListItem><Text>{`On a case, the CRA case button under the summary opens its panel. To keep the panel open on every case, choose Show for all work items in the panel's ••• menu once. JSM's own SLAs on cases are not CRA deadlines; remove them in ${service.key} under Space settings › SLAs if they distract.`}</Text></ListItem>
          ) : null}
        </List>
        {!status.fieldsFound ? <Muted>The CRA status and CRA next deadline fields were not found yet. Run setup again after the app upgrade finishes.</Muted> : null}
      </Section>
    </Stack>
  );
}

/* ----------------------------------------------------------- product line -- */

function AddFirmwareModal({ status, onClose, onStart }) {
  const products = status.products.map((p) => ({ label: p.name, value: p.name }));
  const [product, setProduct] = useState(products[0] || null);
  const [newProduct, setNewProduct] = useState('');
  const [productType, setProductType] = useState(PRODUCT_TYPES[0]);
  const [version, setVersion] = useState('');
  const [fwStatus, setFwStatus] = useState(STATUS_OPTIONS[0]);
  const [markets, setMarkets] = useState([]);
  const [sbom, setSbom] = useState(null);
  const [error, setError] = useState(null);
  const marketOptions = status.memberStates.map((m) => ({ label: m.name, value: m.code }));
  const isNew = !product || product.value === '__new__';

  const onFile = async (files) => {
    setError(null);
    const f = files && files[0];
    if (!f) return setSbom(null);
    const text = fileText(f);
    try {
      const parsed = parseSbom(text);
      setSbom({ name: f.name, text, format: `${parsed.format} ${parsed.specVersion}`.trim(), total: parsed.stats.total, identified: parsed.components.filter((c) => c.cpeKey).length, subject: parsed.subject });
    } catch (e) {
      setSbom(null);
      setError(`${f.name}: ${e.message}`);
    }
  };

  const submit = async () => {
    setError(null);
    const productName = isNew ? newProduct.trim() : product.value;
    if (!productName || !version.trim()) return setError('Choose a product and enter a firmware version.');
    if (!sbom) return setError('Choose the SBOM of this firmware version.');
    if (sbom.text.length > 450000) return setError('The SBOM is larger than 450 KB. Remove the file list or dependency graph from it, or contact us.');
    try {
      onClose();
      await onStart('add-firmware', { productName, newProduct: isNew, productType: isNew ? productType.value : undefined, version: version.trim(), status: fwStatus.value, markets: markets.map((m) => m.value), sbomText: sbom.text, builtFrom: `Uploaded SBOM ${sbom.name}` });
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <Modal onClose={onClose} width="medium">
      <ModalHeader><ModalTitle>Add a firmware version</ModalTitle></ModalHeader>
      <ModalBody>
        <Stack space="space.150">
          <Stack space="space.050">
            <Label labelFor="product">Product<RequiredAsterisk /></Label>
            <Select inputId="product" options={[...products, { label: 'New product…', value: '__new__' }]} value={product} onChange={setProduct} />
          </Stack>
          {isNew ? (
            <Inline space="space.150">
              <Stack space="space.050">
                <Label labelFor="newProduct">New product name<RequiredAsterisk /></Label>
                <Textfield id="newProduct" value={newProduct} onChange={(e) => setNewProduct(e.target.value)} />
              </Stack>
              <Stack space="space.050">
                <Label labelFor="productType">CRA product category</Label>
                <Select inputId="productType" options={PRODUCT_TYPES} value={productType} onChange={setProductType} />
              </Stack>
            </Inline>
          ) : null}
          <Inline space="space.150">
            <Stack space="space.050">
              <Label labelFor="version">Firmware version<RequiredAsterisk /></Label>
              <Textfield id="version" value={version} onChange={(e) => setVersion(e.target.value)} placeholder="for example 4.2" />
            </Stack>
            <Stack space="space.050">
              <Label labelFor="fwStatus">Status</Label>
              <Select inputId="fwStatus" options={STATUS_OPTIONS} value={fwStatus} onChange={setFwStatus} />
            </Stack>
          </Inline>
          <Stack space="space.050">
            <Label labelFor="markets">EU Member States where it is made available</Label>
            <Select inputId="markets" isMulti options={marketOptions} value={markets} onChange={(v) => setMarkets(v || [])} placeholder="Choose Member States" />
          </Stack>
          <FilePicker label="SBOM (CycloneDX or SPDX JSON)" description="Read in your browser and checked before upload." onChange={onFile} />
          {sbom ? (
            <SectionMessage appearance="success" title={sbom.name}>
              <Text>{`${sbom.format} · ${plural(sbom.total, 'package')} · ${sbom.identified} with an identifier (CPE) that can be matched to vulnerability records.`}</Text>
            </SectionMessage>
          ) : null}
          <ErrorBox error={error} />
        </Stack>
      </ModalBody>
      <ModalFooter>
        <ButtonGroup>
          <Button appearance="subtle" onClick={onClose}>Cancel</Button>
          <Button appearance="primary" onClick={submit}>Add and check</Button>
        </ButtonGroup>
      </ModalFooter>
    </Modal>
  );
}

function ProductLineTab({ status, busy, onStart }) {
  const [adding, setAdding] = useState(false);
  const head = {
    cells: [
      { key: 'product', content: 'Product', isSortable: true },
      { key: 'version', content: 'Firmware' },
      { key: 'status', content: 'Status' },
      { key: 'markets', content: 'EU markets' },
      { key: 'kernel', content: 'Linux kernel' },
      { key: 'sbom', content: 'SBOM coverage' },
      { key: 'assets', content: 'Assets' },
    ],
  };
  const rows = status.firmware.map((f) => ({
    key: f.key,
    cells: [
      { key: 'product', content: f.product },
      { key: 'version', content: f.version },
      { key: 'status', content: <FirmwareLozenge status={f.status} /> },
      { key: 'markets', content: f.markets.length ? f.markets.join(', ') : '—' },
      { key: 'kernel', content: f.kernel || '—' },
      { key: 'sbom', content: f.sbomStats ? `${f.sbomStats.identified} of ${f.sbomStats.total} packages identified` : '—' },
      { key: 'assets', content: f.objectKey ? <Link href={`/jira/assets/object/${f.objectKey}`}>{f.objectKey}</Link> : '—' },
    ],
  }));
  return (
    <Stack space="space.200">
      <Inline spread="space-between" alignBlock="center">
        <Text>Firmware versions and their SBOMs. Products and versions live in Assets, where you can edit status and EU markets.</Text>
        <ButtonGroup>
          {!status.demoLoaded ? <LoadingButton isLoading={busy} onClick={() => onStart('demo')}>Load demo product line</LoadingButton> : null}
          <Button appearance="primary" isDisabled={busy} onClick={() => setAdding(true)}>Add firmware version</Button>
        </ButtonGroup>
      </Inline>
      <DynamicTable
        caption="Firmware on record"
        head={head}
        rows={rows}
        emptyView={<EmptyState header="No firmware yet" description="Load the demo product line or add a firmware version with its SBOM." />}
      />
      {status.demoLoaded ? <Muted>The demo maker is fictional. Its SBOMs are the real OpenWrt release SBOMs from downloads.openwrt.org.</Muted> : null}
      <ModalTransition>{adding ? <AddFirmwareModal status={status} onClose={() => setAdding(false)} onStart={onStart} /> : null}</ModalTransition>
    </Stack>
  );
}

/* ----------------------------------------------------------- organisation -- */

function OrganisationTab({ status, onSaved }) {
  const org = status.organisation || {};
  const memberStates = status.memberStates.map((m) => ({ label: m.name, value: m.code }));
  const [manufacturer, setManufacturer] = useState(org.manufacturer || '');
  const [mainEstablishment, setMainEstablishment] = useState(memberStates.find((m) => m.value === org.mainEstablishment) || null);
  const [timeZone, setTimeZone] = useState(TIME_ZONES.find((z) => z.value === org.timeZone) || TIME_ZONES.find((z) => z.value === 'Europe/Berlin'));
  const [primaryRep, setPrimaryRep] = useState(org.primaryRep || null);
  const [backupRep, setBackupRep] = useState(org.backupRep || null);
  const [since, setSince] = useState(status.since || '2026-09-11');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);

  const save = async () => {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await call('saveOrganisation', { manufacturer, mainEstablishment: mainEstablishment ? mainEstablishment.value : '', timeZone: timeZone ? timeZone.value : 'UTC', primaryRep, backupRep, since });
      setSaved(true);
      await onSaved();
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };

  return (
    <Stack space="space.200">
      <Section title="Manufacturer">
        <Stack space="space.050">
          <Label labelFor="manufacturer">Manufacturer name</Label>
          <Textfield id="manufacturer" value={manufacturer} onChange={(e) => setManufacturer(e.target.value)} />
          <Muted>The SRP fills this in from your registration; CRA Desk shows it in drafts so you can check it.</Muted>
        </Stack>
        <Inline space="space.200">
          <Stack space="space.050">
            <Label labelFor="mainEstablishment">Main establishment (Member State)</Label>
            <Select inputId="mainEstablishment" options={memberStates} value={mainEstablishment} onChange={setMainEstablishment} placeholder="Choose a Member State" />
          </Stack>
          <Stack space="space.050">
            <Label labelFor="timeZone">Time zone for deadlines</Label>
            <Select inputId="timeZone" options={TIME_ZONES} value={timeZone} onChange={setTimeZone} />
          </Stack>
        </Inline>
        <Muted>Deadlines count clock hours from the awareness time you record; day and month deadlines keep the same time of day in this zone. No working-day extension is applied.</Muted>
      </Section>
      <Section title="SRP representatives">
        <Text>The people who submit notifications on the ENISA Single Reporting Platform. Cases with a running clock are assigned to the primary representative; reminders mention both.</Text>
        <Inline space="space.200">
          <Box>
            <UserPicker label="Primary representative" name="primaryRep" defaultValue={org.primaryRep || undefined} onChange={(u) => setPrimaryRep(u ? u.id : null)} />
          </Box>
          <Box>
            <UserPicker label="Backup representative" name="backupRep" defaultValue={org.backupRep || undefined} onChange={(u) => setBackupRep(u ? u.id : null)} />
          </Box>
        </Inline>
      </Section>
      <Section title="Check scope">
        <Stack space="space.050">
          <Label labelFor="since">Check exploited vulnerabilities added to the lists since</Label>
          <DatePicker id="since" value={since} onChange={setSince} {...DATE_PICKER_FORMAT} />
          <Muted>Article 14 reporting applies from 11 September 2026. Vulnerabilities on the lists before your start date are still checked by the release gate.</Muted>
        </Stack>
      </Section>
      <Inline space="space.100" alignBlock="center">
        <LoadingButton appearance="primary" isLoading={busy} onClick={save}>Save</LoadingButton>
        {saved ? <Lozenge appearance="success">Saved</Lozenge> : null}
      </Inline>
      <ErrorBox error={error} />
    </Stack>
  );
}

/* ----------------------------------------------------------- release gate -- */

const RESULT = { pass: { label: 'PASS', appearance: 'success' }, review: { label: 'REVIEW', appearance: 'moved' }, fail: { label: 'FAIL', appearance: 'removed' } };

function GateResult({ gate }) {
  const r = RESULT[gate.result];
  const findings = [...gate.findings.map((f) => ({ ...f, kind: 'Exploited, affects this build' })), ...gate.review.map((f) => ({ ...f, kind: `Review: ${f.reason}` }))];
  return (
    <Stack space="space.150">
      <Inline space="space.100" alignBlock="center">
        <Lozenge appearance={r.appearance} isBold>{r.label}</Lozenge>
        <Text>{gate.summary.replace(/^(PASS|FAIL|REVIEW):\s*/, '')}</Text>
      </Inline>
      {findings.length ? (
        <DynamicTable
          head={{ cells: [{ key: 'cve', content: 'CVE' }, { key: 'component', content: 'Component' }, { key: 'kind', content: 'Finding' }, { key: 'why', content: 'Why' }, { key: 'fix', content: 'Fixed in' }] }}
          rows={findings.map((f) => ({
            key: f.cveId + f.kind,
            cells: [
              { key: 'cve', content: <Link href={`https://nvd.nist.gov/vuln/detail/${f.cveId}`} openNewTab>{f.cveId}</Link> },
              { key: 'component', content: `${f.component.label} ${f.component.version || ''}` },
              { key: 'kind', content: f.kind },
              { key: 'why', content: `${f.explanation} (${f.basis})` },
              { key: 'fix', content: f.fixedIn || '—' },
            ],
          }))}
        />
      ) : null}
      <Text>{`Checked: ${gate.checked.map((c) => `${c.label} ${c.version || ''}`.trim()).join(', ')}.`}</Text>
      {gate.notChecked.packages ? (
        <Muted>{`Not checked (${gate.notChecked.packages} packages, no CPE in the SBOM): ${gate.notChecked.examples.join(', ')}${gate.notChecked.packages > gate.notChecked.examples.length ? ', …' : ''}`}</Muted>
      ) : null}
      <Muted>{`Exploited-vulnerability data: ${gate.index.exploitedCves} CVEs, as of ${fmtDay(gate.index.builtAt)} (${gate.origin}).`}</Muted>
    </Stack>
  );
}

function ReleaseGateTab() {
  const [gate, setGate] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [fileName, setFileName] = useState(null);
  const onFile = async (files) => {
    const f = files && files[0];
    setGate(null);
    setError(null);
    if (!f) return;
    setFileName(f.name);
    setBusy(true);
    try {
      const text = fileText(f);
      if (text.length > 450000) throw new Error('The SBOM is larger than 450 KB.');
      setGate(await call('previewGate', { sbomText: text }));
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };
  return (
    <Stack space="space.200">
      <Text>Check a firmware build before you release it: every identified component is matched against all known exploited vulnerabilities, including those older than your check start date.</Text>
      <FilePicker label="Build SBOM (CycloneDX or SPDX JSON)" onChange={onFile} />
      {busy ? <Loading label={`Checking ${fileName}`} /> : null}
      <ErrorBox error={error} />
      {gate ? <Section title={fileName}><GateResult gate={gate} /></Section> : null}
      <Muted>CI pipelines and agents run the same check through the CRA Desk MCP server (tool release-gate).</Muted>
    </Stack>
  );
}

/* ----------------------------------------------------------- data sources -- */

function DataTab({ status, busy, onStart }) {
  const tz = (status.organisation && status.organisation.timeZone) || 'UTC';
  const ix = status.index;
  return (
    <Stack space="space.200">
      <Section title="Exploited-vulnerability index" actions={<LoadingButton isLoading={busy} onClick={() => onStart('refresh-index')}>Refresh from NVD now</LoadingButton>}>
        <Text>{`${ix.count.toLocaleString('en')} exploited CVEs with their affected products, as of ${fmt(ix.builtAt, tz)} (${ix.origin}).`}</Text>
        <Muted>{`Built from every CVE NVD flags as known exploited, plus EU-only entries of the EUVD exploited list. ${ix.unanalysed} of them have no product data in NVD yet; the check reads their CVE records directly. It is refreshed every night.`}</Muted>
      </Section>
      <Section title="Recent checks">
        <DynamicTable
          head={{ cells: [{ key: 'at', content: 'When' }, { key: 'trigger', content: 'Trigger' }, { key: 'read', content: 'Exploited CVEs read' }, { key: 'new', content: 'Added since start date' }, { key: 'cases', content: 'Cases opened / updated' }, { key: 'sources', content: 'Sources' }] }}
          rows={status.lastRuns.map((r) => ({
            key: r.at,
            cells: [
              { key: 'at', content: fmt(r.at, tz) },
              { key: 'trigger', content: r.trigger },
              { key: 'read', content: String(r.exploited) },
              { key: 'new', content: String(r.candidates) },
              { key: 'cases', content: `${(r.created || []).length} / ${(r.updated || []).length}` },
              { key: 'sources', content: `EUVD ${r.sources && r.sources.euvd && r.sources.euvd.ok ? 'ok' : 'unavailable'}, CISA KEV ${r.sources && r.sources.cisaKev && r.sources.cisaKev.ok ? 'ok' : 'unavailable'}` },
            ],
          }))}
          emptyView={<Text>No check has run yet.</Text>}
        />
      </Section>
      <Section title="Sources and notices">
        <List type="unordered">
          {status.attribution.map((a) => <ListItem key={a}><Text>{a}</Text></ListItem>)}
        </List>
        <Muted>CRA Desk only reads public vulnerability data. Nothing about your products or cases leaves Atlassian.</Muted>
      </Section>
    </Stack>
  );
}

/* -------------------------------------------------------------------- app -- */

const App = () => {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  const [job, setJob] = useState(null);
  const [tab, setTab] = useState(0);
  const following = useRef(null);

  const load = useCallback(async () => {
    try {
      setStatus(await call('adminStatus'));
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  const follow = useCallback(async (id) => {
    if (following.current === id) return;
    following.current = id;
    try {
      await waitForJob('jobStatus', id, setJob);
    } finally {
      following.current = null;
      await load();
    }
  }, [load]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (status && status.lastJob && !job) {
      setJob(status.lastJob);
      if (running(status.lastJob)) follow(status.lastJob.id);
    }
  }, [status]);

  const start = async (type, payload = {}) => {
    setError(null);
    try {
      const { jobId } = await call('startJob', { type, payload });
      setJob({ id: jobId, type, state: 'queued', steps: [] });
      await follow(jobId);
    } catch (e) {
      setError(e.message);
    }
  };

  if (!status) return error ? <ErrorBox error={error} title="CRA Desk could not load" /> : <Loading />;
  const busy = running(job);
  const tz = (status.organisation && status.organisation.timeZone) || 'UTC';

  return (
    <Stack space="space.300">
      <Stack space="space.100">
        <Text>Checks every newly exploited vulnerability against the firmware you ship, opens an exposure case when one touches it, and helps you prepare and track CRA Article 14 notifications. You remain responsible for deciding and submitting.</Text>
      </Stack>
      <JobProgress job={job} timeZone={tz} />
      <ErrorBox error={error} />
      {!status.setupDone ? (
        <SetupCard busy={busy} onStart={start} />
      ) : (
        <Tabs id="cra-admin" selected={tab} onChange={setTab}>
          <TabList>
            <Tab>Overview</Tab>
            <Tab>Product line</Tab>
            <Tab>Organisation</Tab>
            <Tab>Release gate</Tab>
            <Tab>Data sources</Tab>
          </TabList>
          <TabPanel><Box paddingBlock="space.200"><OverviewTab status={status} busy={busy} onStart={start} goTo={setTab} /></Box></TabPanel>
          <TabPanel><Box paddingBlock="space.200"><ProductLineTab status={status} busy={busy} onStart={start} /></Box></TabPanel>
          <TabPanel><Box paddingBlock="space.200"><OrganisationTab status={status} onSaved={load} /></Box></TabPanel>
          <TabPanel><Box paddingBlock="space.200"><ReleaseGateTab /></Box></TabPanel>
          <TabPanel><Box paddingBlock="space.200"><DataTab status={status} busy={busy} onStart={start} /></Box></TabPanel>
        </Tabs>
      )}
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
