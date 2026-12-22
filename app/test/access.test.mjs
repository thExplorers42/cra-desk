import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accessVerdict, ACTION_NEEDS, NO_CALLER } from '../src/engine/access.js';

const projects = { service: 'CRA', firmware: 'CRA2' };
const agent = { browseService: true, editService: true, browseFirmware: true, createFirmware: true };
const viewer = { browseService: true, editService: false, browseFirmware: false };
const buildEngineer = { browseService: false, editService: false, browseFirmware: true };
const outsider = { browseService: false, editService: false, browseFirmware: false };

test('every Rovo action and MCP tool has an access rule', () => {
  assert.deepEqual(Object.keys(ACTION_NEEDS).sort(), ['check-exposure', 'draft-srp-fields', 'find-cases', 'get-case', 'link-evidence', 'list-deadlines', 'plan-fix', 'record-decision', 'release-gate', 'save-field-draft']);
});

test('a call that carries no account gets nothing', () => {
  for (const name of Object.keys(ACTION_NEEDS)) {
    const v = accessVerdict(name, null, agent, projects);
    assert.equal(v.allow, false, name);
    assert.equal(v.reason, NO_CALLER);
  }
});

test('an agent of the case project may read and write cases', () => {
  for (const name of Object.keys(ACTION_NEEDS)) assert.deepEqual(accessVerdict(name, 'a1', agent, projects), { allow: true, caseData: true }, name);
});

test('someone who can see cases but not edit them may read, not save drafts or decisions', () => {
  assert.equal(accessVerdict('get-case', 'a1', viewer, projects).allow, true);
  const v = accessVerdict('record-decision', 'a1', viewer, projects);
  assert.equal(v.allow, false);
  assert.match(v.reason, /edit work items in CRA/);
  assert.equal(accessVerdict('save-field-draft', 'a1', viewer, projects).allow, false);
});

test('a build engineer with only the firmware project gets the gate and exposure from firmware data, no cases', () => {
  assert.deepEqual(accessVerdict('release-gate', 'a1', buildEngineer, projects), { allow: true, caseData: false });
  assert.deepEqual(accessVerdict('check-exposure', 'a1', buildEngineer, projects), { allow: true, caseData: false });
  for (const name of ['get-case', 'find-cases', 'list-deadlines', 'draft-srp-fields']) {
    const v = accessVerdict(name, 'a1', buildEngineer, projects);
    assert.equal(v.allow, false, name);
    assert.match(v.reason, /^You need access to CRA in Jira/);
  }
});

test('someone with neither project is told which access they need', () => {
  const v = accessVerdict('release-gate', 'a1', outsider, projects);
  assert.equal(v.allow, false);
  assert.match(v.reason, /^You need access to CRA or CRA2 in Jira for this\. Early Warning answers only with what you can already see in Jira\.$/);
  assert.equal(accessVerdict('get-case', 'a1', null, projects).allow, false);
});

test('planning a fix also needs permission to create work items in the firmware project', () => {
  const v = accessVerdict('plan-fix', 'a1', { ...agent, createFirmware: false }, projects);
  assert.equal(v.allow, false);
  assert.match(v.reason, new RegExp(projects.firmware));
  assert.equal(accessVerdict('link-evidence', 'a1', { ...agent, createFirmware: false }, projects).allow, true);
});

test('screens: reading needs browse, changing needs edit, planning also needs create in the firmware project', () => {
  const projects = { service: 'CRA', firmware: 'CRA2' };
  const v = (need, perms) => accessVerdict(need, 'someone', perms, projects).allow;
  assert.equal(v('screen-read', { browseService: false, browseFirmware: true }), false);
  assert.equal(v('screen-read', { browseService: true }), true);
  assert.equal(v('screen-write', { browseService: true, editService: false }), false);
  assert.equal(v('screen-write', { browseService: true, editService: true }), true);
  assert.equal(v('screen-plan', { editService: true, createFirmware: false }), false);
  assert.equal(v('screen-plan', { editService: true, createFirmware: true }), true);
  assert.equal(accessVerdict('screen-write', null, { editService: true }, projects).allow, false);
});

test('every resolver that changes a case is guarded', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  const lines = src.split('\n').filter((l) => /^resolver\.define\(.*panel\./.test(l));
  const open = lines.filter((l) => !/change\(panel\./.test(l)).map((l) => l.match(/define\('(\w+)'/)[1]);
  assert.deepEqual(open.sort(), ['getCase', 'getDraft', 'getReply']);
});
