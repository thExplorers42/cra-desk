import React, { useCallback, useEffect, useRef, useState } from 'react';
import { router } from '@forge/bridge';
import ForgeReconcilerModule, {
  BarChart, Box, Button, ButtonGroup, DatePicker, DynamicTable, EmptyState, FilePicker, HorizontalStackBarChart, Inline, Label, Link, List, ListItem, LoadingButton, Lozenge,
  Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle, ModalTransition, SectionMessage, Select, Stack, Strong, Tab, TabList, TabPanel, Tabs, Text,
  Textfield, UserPicker, RequiredAsterisk, xcss,
} from '@forge/react';
import { call, LicenceNotice, Section, Muted, Lines, Pair, card, Loading, ErrorBox, JobProgress, Stats, useTour, waitForJob, FirmwareLozenge, fileText, fmt, fmtDay, ago, plural, DATE_PICKER_FORMAT } from './common.jsx';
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

const TOUR = [
  { title: 'Checks run every night', text: 'Early Warning reads the EU and CISA exploited lists and opens a case only when one touches your firmware.', tab: 0 },
  { title: 'Your products', text: 'Add each firmware version with its SBOM. The chart shows how many of its packages can be checked.', tab: 1 },
  { title: 'Who reports', text: 'Set the time zone for deadlines and the people who submit to ENISA.', tab: 2 },
  { title: 'Check before you ship', text: 'Choose a build\'s SBOM to see whether it carries a known exploited vulnerability.', tab: 3 },
];

const tabBody = xcss({ width: '100%', paddingBlock: 'space.200' });
const running = (job) => job && (job.state === 'queued' || job.state === 'running');

/* ------------------------------------------------------------------ setup -- */

function SetupCard({ busy, onStart }) {
  const [serviceKey, setServiceKey] = useState('CRA');
  const [firmwareKey, setFirmwareKey] = useState('CRA2');
  return (
    <Section title="Set up Early Warning">
      <Text>One click creates your workspace. It takes about a minute.</Text>
      <List type="unordered">
        <ListItem><Text><Strong>CRA vulnerability desk</Strong>: a service project for cases and customer reports</Text></ListItem>
        <ListItem><Text><Strong>CRA firmware releases</Strong>: a software project for fix tasks and versions</Text></ListItem>
        <ListItem><Text><Strong>Early Warning products</Strong>: an Assets schema for products, firmware and SBOM components</Text></ListItem>
        <ListItem><Text><Strong>CRA status</Strong> and <Strong>CRA next deadline</Strong>: fields for queues and JQL</Text></ListItem>
      </List>
      <Pair>
        <Stack space="space.050">
          <Label labelFor="serviceKey">Service project key</Label>
          <Textfield id="serviceKey" value={serviceKey} onChange={(e) => setServiceKey(e.target.value.toUpperCase())} />
        </Stack>
        <Stack space="space.050">
          <Label labelFor="firmwareKey">Firmware project key</Label>
          <Textfield id="firmwareKey" value={firmwareKey} onChange={(e) => setFirmwareKey(e.target.value.toUpperCase())} />
        </Stack>
      </Pair>
      <Inline>
        <LoadingButton appearance="primary" isLoading={busy} onClick={() => onStart('setup', { serviceKey, firmwareKey })}>Set up Early Warning</LoadingButton>
      </Inline>
    </Section>
  );
}

/* --------------------------------------------------------------- overview -- */

const MONTH = (m) => new Intl.DateTimeFormat('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' }).format(new Date(`${m}-01T00:00:00Z`));

function OverviewTab({ status, busy, onStart, goTo }) {
  const last = status.lastRuns[0];
  const service = status.projects && status.projects.service;
  if (!status.firmware.length) {
    return (
      <EmptyState header="Add your products" description="Add a firmware version with its SBOM. Early Warning checks it against every exploited vulnerability, now and every night."
        primaryAction={<Button appearance="primary" onClick={() => goTo(1, true)}>Add firmware version</Button>}
        secondaryAction={<LoadingButton isLoading={busy} onClick={() => onStart('demo')}>Load example products</LoadingButton>} />
    );
  }
  const shipped = status.firmware.filter((f) => f.status !== 'in_development').length;
  const months = last && last.byMonth;
  return (
    <Stack space="space.200">
      <Inline spread="space-between" alignBlock="center">
        <Text>{last ? `Last check ${ago(last.at)}` : 'No check has run yet'}</Text>
        <ButtonGroup>
          <LoadingButton isLoading={busy} onClick={() => onStart('check')}>Check now</LoadingButton>
          {service ? <Button appearance="primary" onClick={() => router.navigate(`/jira/servicedesk/projects/${service.key}/queues`)}>Open cases</Button> : null}
        </ButtonGroup>
      </Inline>
      {last ? (
        <Stats items={[
          { key: 'all', label: 'Exploited CVEs', value: last.exploited.toLocaleString('en'), detail: 'EUVD and CISA KEV' },
          { key: 'new', label: 'New', value: last.candidates.toLocaleString('en'), detail: `since ${fmtDay(last.since)}`, tone: 'info' },
          { key: 'hit', label: 'In your firmware', value: (last.touching || []).length, detail: 'opened as cases', tone: (last.touching || []).length ? 'danger' : 'success' },
          { key: 'fw', label: 'Firmware watched', value: status.firmware.length, detail: `${shipped} shipped` },
        ]} />
      ) : null}
      {last && last.errors && last.errors.length ? <Muted>{`${plural(last.errors.length, 'warning')}: ${last.errors.slice(0, 2).join(' · ')}`}</Muted> : null}
      {months ? (
        <Box xcss={card}><BarChart title="Exploited CVEs added per month" subtitle="EUVD and CISA KEV, last 12 months" height={260} showBorder={false} hideMenu
          data={months.map((m) => ({ month: MONTH(m.month), cves: m.n }))} xAccessor="month" yAccessor="cves" /></Box>
      ) : null}
      <Section title="Workspace">
        <List type="unordered">
          {service ? <ListItem><Text><Link href={`/jira/servicedesk/projects/${service.key}/queues`}>{service.name}</Link>: cases and reports. The overview is under Queues › Apps.</Text></ListItem> : null}
          {status.projects && status.projects.firmware ? <ListItem><Text><Link href={`/browse/${status.projects.firmware.key}`}>{status.projects.firmware.name}</Link>: fix tasks and releases</Text></ListItem> : null}
          {status.assets ? <ListItem><Text><Link href={`/jira/assets/object-schema/${status.assets.schemaId}`}>Early Warning products</Link>: products, firmware and SBOM components in Assets</Text></ListItem> : null}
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
            <Pair>
              <Stack space="space.050">
                <Label labelFor="newProduct">New product name<RequiredAsterisk /></Label>
                <Textfield id="newProduct" value={newProduct} onChange={(e) => setNewProduct(e.target.value)} />
              </Stack>
              <Stack space="space.050">
                <Label labelFor="productType">CRA product category</Label>
                <Select inputId="productType" options={PRODUCT_TYPES} value={productType} onChange={setProductType} />
              </Stack>
            </Pair>
          ) : null}
          <Pair>
            <Stack space="space.050">
              <Label labelFor="version">Firmware version<RequiredAsterisk /></Label>
              <Textfield id="version" value={version} onChange={(e) => setVersion(e.target.value)} placeholder="for example 4.2" />
            </Stack>
            <Stack space="space.050">
              <Label labelFor="fwStatus">Status</Label>
              <Select inputId="fwStatus" options={STATUS_OPTIONS} value={fwStatus} onChange={setFwStatus} />
            </Stack>
          </Pair>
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

function ProductLineTab({ status, busy, onStart, adding, setAdding }) {
  const covered = status.firmware.filter((f) => f.sbomStats);
  const head = {
    cells: [
      { key: 'product', content: 'Product' },
      { key: 'version', content: 'Firmware' },
      { key: 'status', content: 'Status' },
      { key: 'markets', content: 'EU markets' },
      { key: 'kernel', content: 'Linux kernel' },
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
      { key: 'assets', content: f.objectKey ? <Link href={`/jira/assets/object/${f.objectKey}`}>View</Link> : '—' },
    ],
  }));
  return (
    <Stack space="space.200">
      <Inline spread="space-between" alignBlock="center">
        <Text>{plural(status.firmware.length, 'firmware version')}</Text>
        <ButtonGroup>
          {!status.demoLoaded && !status.firmware.length ? <LoadingButton isLoading={busy} onClick={() => onStart('demo')}>Load example products</LoadingButton> : null}
          <Button appearance="primary" isDisabled={busy} onClick={() => setAdding(true)}>Add firmware version</Button>
        </ButtonGroup>
      </Inline>
      <Section title="Firmware">
        <DynamicTable
          head={head}
          rows={rows}
          emptyView={<EmptyState header="No firmware yet" description="Add a firmware version with its SBOM." />}
        />
      </Section>
      {covered.length ? (
        <Box xcss={card}><HorizontalStackBarChart title="SBOM coverage" subtitle="Packages in each firmware version that Early Warning can check" height={80 + covered.length * 34} showBorder={false} hideMenu
          data={[...covered].reverse().flatMap((f) => [
            { firmware: `${f.product} ${f.version}`, packages: f.sbomStats.identified, coverage: 'Checked' },
            { firmware: `${f.product} ${f.version}`, packages: f.sbomStats.total - f.sbomStats.identified, coverage: 'No identifier' },
          ])}
          xAccessor="firmware" yAccessor="packages" colorAccessor="coverage" colorPalette={[{ key: 'Checked', value: '#357DE8' }, { key: 'No identifier', value: '#B7B9BE' }]} /></Box>
      ) : null}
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
          <Muted>Shown in notification drafts.</Muted>
        </Stack>
        <Pair>
          <Stack space="space.050">
            <Label labelFor="mainEstablishment">Main establishment (Member State)</Label>
            <Select inputId="mainEstablishment" options={memberStates} value={mainEstablishment} onChange={setMainEstablishment} placeholder="Choose a Member State" />
          </Stack>
          <Stack space="space.050">
            <Label labelFor="timeZone">Time zone for deadlines</Label>
            <Select inputId="timeZone" options={TIME_ZONES} value={timeZone} onChange={setTimeZone} />
          </Stack>
        </Pair>
        <Muted>Deadlines count clock hours, including weekends and holidays.</Muted>
      </Section>
      <Section title="SRP representatives">
        <Text>They submit notifications to ENISA. Cases with a running clock are assigned to the primary; reminders mention both.</Text>
        <Pair>
          <Box>
            <UserPicker label="Primary representative" name="primaryRep" defaultValue={org.primaryRep || undefined} onChange={(u) => setPrimaryRep(u ? u.id : null)} />
          </Box>
          <Box>
            <UserPicker label="Backup representative" name="backupRep" defaultValue={org.backupRep || undefined} onChange={(u) => setBackupRep(u ? u.id : null)} />
          </Box>
        </Pair>
      </Section>
      <Section title="Check scope">
        <Stack space="space.050">
          <Label labelFor="since">Check exploited vulnerabilities added to the lists since</Label>
          <DatePicker id="since" value={since} onChange={setSince} {...DATE_PICKER_FORMAT} />
          <Muted>Article 14 reporting applies from 11 September 2026. The release gate checks older entries too.</Muted>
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

const RESULT = { pass: { label: 'Pass', detail: 'No known exploited vulnerability', tone: 'success' }, review: { label: 'Review', detail: 'A person should look', tone: 'warning' }, fail: { label: 'Fail', detail: 'Fix before release', tone: 'danger' } };

function GateResult({ gate }) {
  const r = RESULT[gate.result];
  const findings = [...gate.findings.map((f) => ({ ...f, kind: 'Affects this build' })), ...gate.review.map((f) => ({ ...f, kind: `Review: ${f.reason}` }))];
  return (
    <Stack space="space.150">
      <Stats items={[
        { key: 'result', label: 'Result', value: r.label, detail: r.detail, tone: r.tone },
        { key: 'bad', label: 'Exploited, affects this build', value: gate.findings.length, tone: gate.findings.length ? 'danger' : 'neutral' },
        { key: 'review', label: 'To review', value: gate.review.length, tone: gate.review.length ? 'warning' : 'neutral' },
        { key: 'skip', label: 'Packages not checked', value: gate.notChecked.packages, detail: 'no identifier in the SBOM' },
      ]} />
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
      <Muted>{`Exploited-vulnerability data: ${Number(gate.index.exploitedCves).toLocaleString('en')} CVEs, as of ${fmtDay(gate.index.builtAt)}.`}</Muted>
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
      <Section title="Check a build before you release it">
        <Text>Early Warning compares the build's SBOM with every known exploited vulnerability.</Text>
        <FilePicker label="Build SBOM (CycloneDX or SPDX JSON)" onChange={onFile} />
        <Muted>Agents run the same check over MCP with the release-gate tool.</Muted>
      </Section>
      {busy ? <Loading label={`Checking ${fileName}`} /> : null}
      <ErrorBox error={error} />
      {gate ? <Section title={fileName}><GateResult gate={gate} /></Section> : null}
    </Stack>
  );
}

/* ----------------------------------------------------------- data sources -- */

const startedBy = (t) => (/^scheduled/.test(t) ? 'Nightly check' : /^(manual|Check now)/.test(t) ? 'Check now' : t.charAt(0).toUpperCase() + t.slice(1));
const sourcesRead = ({ euvd, cisaKev }) => {
  const missing = [!(euvd && euvd.ok) && 'EUVD', !(cisaKev && cisaKev.ok) && 'CISA KEV'].filter(Boolean);
  return missing.length ? `${missing.join(' and ')} unavailable` : 'EUVD, CISA KEV';
};

function DataTab({ status, busy, onStart }) {
  const tz = (status.organisation && status.organisation.timeZone) || 'UTC';
  const ix = status.index;
  return (
    <Stack space="space.200">
      <Section title="Exploited-vulnerability index" actions={<LoadingButton isLoading={busy} onClick={() => onStart('refresh-index')}>Refresh now</LoadingButton>}>
        <Lines><Text>{`${ix.count.toLocaleString('en')} exploited CVEs with their affected products, as of ${fmt(ix.builtAt, tz)}.`}</Text>
        <Muted>{`Refreshed every night. ${plural(ix.unanalysed, 'CVE')} without product data in NVD ${ix.unanalysed === 1 ? 'is' : 'are'} checked against the CVE record.`}</Muted></Lines>
      </Section>
      <Section title="Recent checks">
        <DynamicTable
          head={{ cells: [{ key: 'at', content: 'When' }, { key: 'trigger', content: 'Started by' }, { key: 'read', content: 'Exploited CVEs' }, { key: 'new', content: 'New' }, { key: 'cases', content: 'Cases' }, { key: 'sources', content: 'Sources' }] }}
          rows={status.lastRuns.map((r) => ({
            key: r.at,
            cells: [
              { key: 'at', content: fmt(r.at, tz) },
              { key: 'trigger', content: startedBy(r.trigger) },
              { key: 'read', content: r.exploited.toLocaleString('en') },
              { key: 'new', content: String(r.candidates) },
              { key: 'cases', content: `${(r.created || []).length} opened, ${(r.updated || []).length} updated` },
              { key: 'sources', content: sourcesRead(r.sources || {}) },
            ],
          }))}
          emptyView={<Text>No check has run yet.</Text>}
        />
      </Section>
      <Section title="Sources and notices">
        <List type="unordered">
          {status.attribution.map((a) => <ListItem key={a}><Text>{a}</Text></ListItem>)}
        </List>
        <Muted>Nothing about your products or cases leaves Atlassian.</Muted>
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
  const [adding, setAdding] = useState(false);
  // A finished job's message belongs to the tab it was started on.
  const show = (i) => {
    setTab(i);
    setJob((j) => (j && j.state === 'done' ? null : j));
  };
  const tour = useTour('admin', TOUR, show);
  const goTo = (i, add) => {
    setTab(i);
    if (add) setAdding(true);
  };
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
    // A job that finished before this visit is old news; one still running or failed is not.
    if (status && status.lastJob && !job && status.lastJob.state !== 'done') {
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

  if (!status) return error ? <ErrorBox error={error} title="Early Warning could not load" onRetry={load} /> : <Loading />;
  const busy = running(job);

  return (
    <Stack space="space.300">
      <Inline spread="space-between" alignBlock="center">
        <Text color="color.text.subtle">Exploited-vulnerability checks and Cyber Resilience Act reporting for the firmware you ship.</Text>
        {status.setupDone ? tour.button : null}
      </Inline>
      {status.setupDone ? tour.card : null}
      <JobProgress job={job} />
      <ErrorBox error={error} />
      {!status.setupDone ? (
        <SetupCard busy={busy} onStart={start} />
      ) : (
        <Tabs id="cra-admin" selected={tab} onChange={show}>
          <TabList>
            <Tab>Overview</Tab>
            <Tab>Product line</Tab>
            <Tab>Organisation</Tab>
            <Tab>Release gate</Tab>
            <Tab>Data sources</Tab>
          </TabList>
          <TabPanel><Box xcss={tabBody}><OverviewTab status={status} busy={busy} onStart={start} goTo={goTo} /></Box></TabPanel>
          <TabPanel><Box xcss={tabBody}><ProductLineTab status={status} busy={busy} onStart={start} adding={adding} setAdding={setAdding} /></Box></TabPanel>
          <TabPanel><Box xcss={tabBody}><OrganisationTab status={status} onSaved={load} /></Box></TabPanel>
          <TabPanel><Box xcss={tabBody}><ReleaseGateTab /></Box></TabPanel>
          <TabPanel><Box xcss={tabBody}><DataTab status={status} busy={busy} onStart={start} /></Box></TabPanel>
        </Tabs>
      )}
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <LicenceNotice />
    <App />
  </React.StrictMode>,
);
