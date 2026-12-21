import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planFixSummary } from '../src/engine/fixplan.js';

const branchRouter = {
  product: 'Branch Router',
  affectedVersions: ['2.8', '3.0'],
  fixedIn: ['5.15.210', '6.12.94'],
  componentLabel: 'Linux kernel',
  candidate: { version: '3.1', firmwareStatus: 'in_development', componentVersion: '6.12.122' },
};
const edgeGateway = {
  product: 'Edge Gateway',
  affectedVersions: ['3.4'],
  fixedIn: ['5.15.210'],
  componentLabel: 'Linux kernel',
  candidate: { version: '4.1', firmwareStatus: 'on_market', componentVersion: '6.6.144' },
};

test('plan fix: the build in development names its own fixed kernel, not another branch', () => {
  assert.equal(planFixSummary(branchRouter, '3.1', 'CVE-2026-52910'), 'Branch Router 3.1: ship with the fixed Linux kernel 6.12.122 (CVE-2026-52910)');
});

test('plan fix: another version names the upstream fixes of the affected branches', () => {
  assert.equal(planFixSummary(branchRouter, '3.0.1', 'CVE-2026-52910'), 'Branch Router 3.0.1: ship Linux kernel 5.15.210 or 6.12.94 or later (CVE-2026-52910)');
  assert.equal(planFixSummary(edgeGateway, '3.5', 'CVE-2026-52910'), 'Edge Gateway 3.5: ship Linux kernel 5.15.210 or later (CVE-2026-52910)');
});

test('plan fix: no version yet, and no upstream fix known', () => {
  assert.equal(planFixSummary(edgeGateway, '', 'CVE-2026-52910'), 'Edge Gateway: ship Linux kernel 5.15.210 or later (CVE-2026-52910)');
  assert.equal(planFixSummary({ ...edgeGateway, fixedIn: [], componentLabel: null }, '3.5', 'CVE-1'), 'Edge Gateway 3.5: ship a fixed component (CVE-1)');
});
