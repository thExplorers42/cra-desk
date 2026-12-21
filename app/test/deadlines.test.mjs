import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStages,
  nextDeadline,
  describeTimeLeft,
  remindersDue,
  addCalendarDays,
  addCalendarMonths,
} from '../src/engine/deadlines.js';

const byKey = (stages) => Object.fromEntries(stages.map((s) => [s.key, s]));

test('AEV: 24 h and 72 h run from awareness; the final report waits for a fix', () => {
  const s = byKey(computeStages({ type: 'aev', awarenessAt: '2026-12-21T09:00:00Z' }, { now: '2026-12-21T10:00:00Z' }));
  assert.equal(s.ew.dueAt, '2026-12-22T09:00:00.000Z');
  assert.equal(s.notification.dueAt, '2026-12-24T09:00:00.000Z');
  assert.equal(s.final.dueAt, null);
  assert.equal(s.final.state, 'waiting');
  assert.match(s.final.waitingFor, /corrective or mitigating measure/);
  assert.equal(s.ew.state, 'open');
});

test('a waiting stage names what it waits for as a phrase that reads after "waiting for"', () => {
  const aev = byKey(computeStages({ type: 'aev', awarenessAt: '2026-12-21T09:00:00Z' }));
  const si = byKey(computeStages({ type: 'si', awarenessAt: '2026-12-21T09:00:00Z' }));
  assert.equal(`waiting for ${aev.final.waitingFor}`, 'waiting for a corrective or mitigating measure to become available');
  assert.equal(`waiting for ${si.final.waitingFor}`, 'waiting for the incident notification to be submitted');
  for (const s of [...Object.values(aev), ...Object.values(si)]) assert.equal(s.waitingFor === null, s.state !== 'waiting', `${s.key}: waitingFor only while waiting`);
});

test('AEV: awareness earlier than now (backdated) can already be overdue', () => {
  const s = byKey(computeStages({ type: 'aev', awarenessAt: '2026-12-19T08:00:00Z' }, { now: '2026-12-21T10:00:00Z' }));
  assert.equal(s.ew.state, 'overdue');
  assert.equal(s.notification.state, 'open');
});

test('AEV: final report is 14 calendar days after the fix, same wall-clock time in the zone', () => {
  // No daylight-saving change in between
  let s = byKey(computeStages({ type: 'aev', awarenessAt: '2026-12-21T09:00:00Z', fixAvailableAt: '2027-01-05T10:00:00Z' }, { timeZone: 'Europe/Berlin' }));
  assert.equal(s.final.dueAt, '2027-01-19T10:00:00.000Z');
  // Across the spring change in Berlin: 11:00 CET -> 11:00 CEST, one clock hour earlier than 336 h
  s = byKey(computeStages({ type: 'aev', awarenessAt: '2027-03-18T09:00:00Z', fixAvailableAt: '2027-03-20T10:00:00Z' }, { timeZone: 'Europe/Berlin' }));
  assert.equal(s.final.dueAt, '2027-04-03T09:00:00.000Z');
  s = byKey(computeStages({ type: 'aev', awarenessAt: '2027-03-18T09:00:00Z', fixAvailableAt: '2027-03-20T10:00:00Z' }, { timeZone: 'UTC' }));
  assert.equal(s.final.dueAt, '2027-04-03T10:00:00.000Z');
});

test('AEV: a fix that existed before awareness is flagged', () => {
  const s = byKey(computeStages({ type: 'aev', awarenessAt: '2026-12-21T09:00:00Z', fixAvailableAt: '2026-12-15T09:00:00Z' }, { now: '2026-12-21T10:00:00Z' }));
  assert.equal(s.final.dueAt, '2026-12-29T09:00:00.000Z');
  assert.equal(s.final.beforeAwareness, true);
});

test('SI: final report is one month after the incident notification submission, clamped to month end', () => {
  let s = byKey(
    computeStages({
      type: 'si',
      awarenessAt: '2027-01-29T12:00:00Z',
      submissions: { ew: { at: '2027-01-30T08:00:00Z' }, notification: { at: '2027-01-31T15:00:00Z', ref: 'DEMO-SRP-2' } },
    }),
  );
  assert.equal(s.final.dueAt, '2027-02-28T15:00:00.000Z');
  assert.equal(s.notification.state, 'submitted');
  assert.equal(s.notification.late, false);
  // leap year
  s = byKey(computeStages({ type: 'si', awarenessAt: '2028-01-29T12:00:00Z', submissions: { notification: { at: '2028-01-31T15:00:00Z' } } }));
  assert.equal(s.final.dueAt, '2028-02-29T15:00:00.000Z');
});

test('SI: before the notification is submitted the final report waits; "covered" falls back to the early warning', () => {
  let s = byKey(computeStages({ type: 'si', awarenessAt: '2027-01-10T12:00:00Z' }, { now: '2027-01-10T13:00:00Z' }));
  assert.equal(s.final.state, 'waiting');
  s = byKey(
    computeStages({
      type: 'si',
      awarenessAt: '2027-01-10T12:00:00Z',
      submissions: { ew: { at: '2027-01-11T09:00:00Z' }, notification: { at: '2027-01-11T09:00:00Z', kind: 'covered' } },
    }),
  );
  assert.equal(s.notification.state, 'covered');
  assert.equal(s.final.dueAt, '2027-02-11T09:00:00.000Z');
});

test('late submissions are marked', () => {
  const s = byKey(computeStages({ type: 'aev', awarenessAt: '2026-12-21T09:00:00Z', submissions: { ew: { at: '2026-12-22T09:30:00Z' } } }));
  assert.equal(s.ew.late, true);
});

test('bad input is refused with a plain message', () => {
  assert.throws(() => computeStages({ type: 'aev' }), /awareness date and time is required/);
  assert.throws(() => computeStages({ type: 'x', awarenessAt: '2026-12-21T09:00:00Z' }), /Unknown notification type/);
});

test('calendar helpers', () => {
  assert.equal(addCalendarMonths('2027-01-31T23:30:00Z', 1, 'UTC'), '2027-02-28T23:30:00.000Z');
  // 00:30 CET on 1 Feb in Berlin -> 00:30 CET on 1 Mar
  assert.equal(addCalendarMonths('2027-01-31T23:30:00Z', 1, 'Europe/Berlin'), '2027-02-28T23:30:00.000Z');
  assert.equal(addCalendarMonths('2027-12-15T10:00:00Z', 1, 'UTC'), '2028-01-15T10:00:00.000Z');
  assert.equal(addCalendarDays('2026-12-25T10:00:00Z', 14, 'UTC'), '2027-01-08T10:00:00.000Z');
});

test('an invalid time zone falls back to UTC', () => {
  const s = byKey(computeStages({ type: 'aev', awarenessAt: '2026-12-21T09:00:00Z', fixAvailableAt: '2027-01-05T10:00:00Z' }, { timeZone: 'Mars/Olympus' }));
  assert.equal(s.final.dueAt, '2027-01-19T10:00:00.000Z');
});

test('next deadline is the earliest unsubmitted stage across notifications', () => {
  const ns = [
    { id: 'n1', type: 'aev', awarenessAt: '2026-12-21T09:00:00Z', submissions: { ew: { at: '2026-12-21T15:00:00Z' } } },
    { id: 'n2', type: 'aev', awarenessAt: '2026-12-22T06:00:00Z' },
  ];
  const next = nextDeadline(ns, { now: '2026-12-22T07:00:00Z' });
  assert.deepEqual(next, { notificationId: 'n2', stage: 'ew', label: 'Early warning', dueAt: '2026-12-23T06:00:00.000Z', state: 'open' });
  assert.equal(nextDeadline([]), null);
});

test('time left reads naturally', () => {
  assert.equal(describeTimeLeft('2026-12-22T09:00:00Z', '2026-12-21T09:50:00Z').text, '23 h 10 min left');
  assert.equal(describeTimeLeft('2026-12-24T13:00:00Z', '2026-12-22T09:00:00Z').text, '2 days 4 h left');
  assert.equal(describeTimeLeft('2026-12-22T09:00:00Z', '2026-12-22T12:05:00Z').text, '3 h 5 min overdue');
  assert.equal(describeTimeLeft('2026-12-22T09:00:00Z', '2026-12-22T08:35:00Z').text, '25 min left');
});

test('reminders go out once per threshold, the tightest one first', () => {
  const ns = [{ id: 'n1', type: 'aev', awarenessAt: '2026-12-21T09:00:00Z' }];
  // 5 h before the early warning is due
  let r = remindersDue(ns, { now: '2026-12-22T04:00:00Z' });
  assert.deepEqual(r.map((x) => x.key), ['n1:ew:6']);
  r = remindersDue(ns, { now: '2026-12-22T04:30:00Z', sent: ['n1:ew:6'] });
  assert.equal(r.length, 0);
  // 30 min before: the 1 h reminder
  r = remindersDue(ns, { now: '2026-12-22T08:30:00Z', sent: ['n1:ew:6'] });
  assert.deepEqual(r.map((x) => x.key), ['n1:ew:1']);
  // overdue: one more
  r = remindersDue(ns, { now: '2026-12-22T09:30:00Z', sent: ['n1:ew:6', 'n1:ew:1'] });
  assert.deepEqual(r.map((x) => x.key), ['n1:ew:0']);
  assert.equal(r[0].overdue, true);
  // submitted stages never remind
  r = remindersDue([{ ...ns[0], submissions: { ew: { at: '2026-12-21T20:00:00Z' } } }], { now: '2026-12-22T08:30:00Z' });
  assert.equal(r.length, 0);
});
