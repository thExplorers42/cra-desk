/**
 * CRA Article 14 reporting clocks.
 *
 * Every deadline is computed from a time a person entered (awareness, a fix being
 * available, a submission). Nothing here starts a clock on its own.
 *
 *   Actively exploited vulnerability (Art 14(2)):
 *     early warning        within 24 hours of becoming aware
 *     notification         within 72 hours of becoming aware
 *     final report         no later than 14 days after a corrective or mitigating measure is available
 *   Severe incident (Art 14(4)):
 *     early warning        within 24 hours of becoming aware
 *     notification         within 72 hours of becoming aware
 *     final report         within one month after the submission of the incident notification
 *
 * Hours are clock hours (weekends and holidays count). Days and months keep the same
 * wall-clock time in the organisation's time zone; when the target month has no such
 * day, the deadline falls on that month's last day. No "next working day" extension
 * is ever applied, so the computed time is never later than the legal one.
 */

export const NOTIFICATION_TYPES = Object.freeze({
  aev: { key: 'aev', label: 'Actively exploited vulnerability', article: 'Art 14(2)' },
  si: { key: 'si', label: 'Severe incident', article: 'Art 14(4)' },
});

export const STAGES = Object.freeze({
  aev: [
    { key: 'ew', label: 'Early warning', rule: 'Within 24 hours of becoming aware (Art 14(2)(a))' },
    { key: 'notification', label: 'Vulnerability notification', rule: 'Within 72 hours of becoming aware (Art 14(2)(b))' },
    { key: 'final', label: 'Final report', rule: 'No later than 14 days after a corrective or mitigating measure is available (Art 14(2)(c))' },
  ],
  si: [
    { key: 'ew', label: 'Early warning', rule: 'Within 24 hours of becoming aware (Art 14(4)(a))' },
    { key: 'notification', label: 'Incident notification', rule: 'Within 72 hours of becoming aware (Art 14(4)(b))' },
    { key: 'final', label: 'Final report', rule: 'Within one month after the submission of the incident notification (Art 14(4)(c))' },
  ],
});

const HOUR = 3600 * 1000;

function toDate(value) {
  if (value === null || value === undefined || value === '') return null;
  const d = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function addHours(value, hours) {
  const d = toDate(value);
  return d ? new Date(d.getTime() + hours * HOUR).toISOString() : null;
}

/* ------------------------------------------------- wall-clock arithmetic -- */

function zoneParts(date, timeZone) {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const p = Object.fromEntries(fmt.formatToParts(date).filter((x) => x.type !== 'literal').map((x) => [x.type, Number(x.value)]));
  return { year: p.year, month: p.month, day: p.day, hour: p.hour, minute: p.minute, second: p.second, ms: date.getUTCMilliseconds() };
}

/** Offset of the zone from UTC at a given instant, in ms. */
function zoneOffset(date, timeZone) {
  const p = zoneParts(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second, p.ms);
  return asUtc - date.getTime();
}

/** The instant at which the zone's wall clock shows the given parts. */
function fromZoneParts(p, timeZone) {
  const guess = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second, p.ms || 0);
  let t = guess - zoneOffset(new Date(guess), timeZone);
  // A second pass settles instants near a daylight-saving change.
  t = guess - zoneOffset(new Date(t), timeZone);
  // When the clocks go back, a wall-clock time happens twice: take the earlier
  // instant, so a deadline is never later than the legal one.
  const earlier = zoneParts(new Date(t - HOUR), timeZone);
  if (earlier.year === p.year && earlier.month === p.month && earlier.day === p.day && earlier.hour === p.hour && earlier.minute === p.minute) t -= HOUR;
  return new Date(t);
}

function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function isValidTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone }).format(0);
    return true;
  } catch (e) {
    return false;
  }
}

/**
 * The instant at which the zone's wall clock shows `date` ("2026-12-21") and `time`
 * ("09:30"). Returns null for input that is not a real date and time.
 */
export function wallClockToIso(date, time, timeZone = 'UTC') {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date || ''));
  const tm = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(time || ''));
  if (!dm || !tm || !isValidTimeZone(timeZone)) return null;
  const p = { year: Number(dm[1]), month: Number(dm[2]), day: Number(dm[3]), hour: Number(tm[1]), minute: Number(tm[2]), second: Number(tm[3] || 0), ms: 0 };
  if (p.month < 1 || p.month > 12 || p.day < 1 || p.day > daysInMonth(p.year, p.month) || p.hour > 23 || p.minute > 59 || p.second > 59) return null;
  return fromZoneParts(p, timeZone).toISOString();
}

/** Date ("2026-12-21") and time ("09:30") of an instant on the zone's wall clock. */
export function isoToWallClock(value, timeZone = 'UTC') {
  const d = toDate(value);
  if (!d || !isValidTimeZone(timeZone)) return null;
  const p = zoneParts(d, timeZone);
  const two = (n) => String(n).padStart(2, '0');
  return { date: `${p.year}-${two(p.month)}-${two(p.day)}`, time: `${two(p.hour)}:${two(p.minute)}` };
}

/** Same wall-clock time `days` calendar days later, in the given zone. */
export function addCalendarDays(value, days, timeZone = 'UTC') {
  const d = toDate(value);
  if (!d) return null;
  const p = zoneParts(d, timeZone);
  const target = new Date(Date.UTC(p.year, p.month - 1, p.day + days));
  return fromZoneParts({ ...p, year: target.getUTCFullYear(), month: target.getUTCMonth() + 1, day: target.getUTCDate() }, timeZone).toISOString();
}

/** Same wall-clock time `months` later; clamped to the last day of a shorter month. */
export function addCalendarMonths(value, months, timeZone = 'UTC') {
  const d = toDate(value);
  if (!d) return null;
  const p = zoneParts(d, timeZone);
  const index = p.year * 12 + (p.month - 1) + months;
  const year = Math.floor(index / 12);
  const month = (index % 12) + 1;
  const day = Math.min(p.day, daysInMonth(year, month));
  return fromZoneParts({ ...p, year, month, day }, timeZone).toISOString();
}

/* ------------------------------------------------------------- the clocks -- */

/**
 * Compute every stage of one notification.
 *
 * @param {object} n notification: { type: 'aev'|'si', awarenessAt, fixAvailableAt?, submissions: { ew?, notification?, final? } }
 *   A submission is { at, ref?, by?, kind?: 'submitted'|'covered' }. "covered" records that the
 *   information was already provided in an earlier submission ("unless the relevant information has
 *   already been provided").
 * @param {{now?: Date|string, timeZone?: string}} [opts]
 * @returns {Array<{key,label,rule,dueAt,waitingFor,submission,state,beforeAwareness?}>}
 *   state: submitted | covered | waiting | open | overdue
 *   waitingFor: what a stage without a deadline waits for, as a phrase that follows "waiting for"
 */
export function computeStages(n, { now = new Date(), timeZone = 'UTC' } = {}) {
  const type = n && STAGES[n.type] ? n.type : null;
  if (!type) throw new Error('Unknown notification type. Use "aev" or "si".');
  const awareness = toDate(n.awarenessAt);
  if (!awareness) throw new Error('An awareness date and time is required to start the clocks.');
  const zone = isValidTimeZone(timeZone) ? timeZone : 'UTC';
  const subs = n.submissions || {};
  const nowDate = toDate(now) || new Date();

  const due = { ew: addHours(awareness, 24), notification: addHours(awareness, 72), final: null };
  const waiting = { ew: null, notification: null, final: null };
  let beforeAwareness = false;

  if (type === 'aev') {
    const fix = toDate(n.fixAvailableAt);
    if (fix) {
      due.final = addCalendarDays(fix, 14, zone);
      beforeAwareness = fix.getTime() < awareness.getTime();
    } else {
      waiting.final = 'a corrective or mitigating measure to become available';
    }
  } else {
    const basis = submissionTime(subs.notification) || (subs.notification && subs.notification.kind === 'covered' ? submissionTime(subs.ew) : null);
    if (basis) due.final = addCalendarMonths(basis, 1, zone);
    else waiting.final = 'the incident notification to be submitted';
  }

  return STAGES[type].map((s) => {
    const submission = subs[s.key] && toDate(subs[s.key].at) ? subs[s.key] : null;
    let state;
    if (submission) state = submission.kind === 'covered' ? 'covered' : 'submitted';
    else if (!due[s.key]) state = 'waiting';
    else state = new Date(due[s.key]).getTime() < nowDate.getTime() ? 'overdue' : 'open';
    const out = { key: s.key, label: s.label, rule: s.rule, dueAt: due[s.key], waitingFor: waiting[s.key], submission, state };
    if (s.key === 'final' && type === 'aev' && beforeAwareness) out.beforeAwareness = true;
    if (submission && due[s.key]) out.late = new Date(submission.at).getTime() > new Date(due[s.key]).getTime();
    return out;
  });
}

function submissionTime(sub) {
  return sub && sub.kind !== 'covered' && toDate(sub.at) ? sub.at : null;
}

/**
 * The earliest stage still to be submitted across notifications, or null.
 * @param {Array<object>} notifications each with an id and the fields computeStages needs
 */
export function nextDeadline(notifications = [], { now = new Date(), timeZone = 'UTC' } = {}) {
  let best = null;
  for (const n of notifications) {
    if (!n || !n.awarenessAt) continue;
    for (const s of computeStages(n, { now, timeZone })) {
      if (!s.dueAt || s.submission) continue;
      if (!best || s.dueAt < best.dueAt) best = { notificationId: n.id || null, stage: s.key, label: s.label, dueAt: s.dueAt, state: s.state };
    }
  }
  return best;
}

/** "23 h 10 min left", "2 days 4 h left", "3 h 5 min overdue". */
export function describeTimeLeft(dueAt, now = new Date()) {
  const due = toDate(dueAt);
  const n = toDate(now);
  if (!due || !n) return null;
  const ms = due.getTime() - n.getTime();
  const overdue = ms < 0;
  const abs = Math.abs(ms);
  const minutes = Math.floor(abs / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;
  let text;
  if (days >= 2) text = `${days} days${hours ? ` ${hours} h` : ''}`;
  else if (minutes >= 60) text = `${days * 24 + hours} h${mins ? ` ${mins} min` : ''}`;
  else text = `${mins} min`;
  return { ms, overdue, text: overdue ? `${text} overdue` : `${text} left` };
}

/** Remind when a stage is due within 6 h, within 1 h, and once when it is overdue (0). */
export const REMINDER_THRESHOLDS_HOURS = [6, 1, 0];

/**
 * Reminders that should go out now: for every open stage whose due time is within a
 * threshold, once per threshold. `sent` holds keys already sent ("<notificationId>:<stage>:<threshold>").
 */
export function remindersDue(notifications = [], { now = new Date(), timeZone = 'UTC', sent = [] } = {}) {
  const done = new Set(sent);
  const out = [];
  const nowMs = (toDate(now) || new Date()).getTime();
  for (const n of notifications) {
    if (!n || !n.awarenessAt) continue;
    for (const s of computeStages(n, { now, timeZone })) {
      if (!s.dueAt || s.submission) continue;
      const left = new Date(s.dueAt).getTime() - nowMs;
      // the tightest threshold already crossed; skip the wider ones so only one reminder goes out
      const crossed = REMINDER_THRESHOLDS_HOURS.filter((h) => left <= h * HOUR).sort((a, b) => a - b)[0];
      if (crossed === undefined) continue;
      const key = `${n.id || 'n'}:${s.key}:${crossed}`;
      if (done.has(key)) continue;
      out.push({ key, notificationId: n.id || null, stage: s.key, label: s.label, dueAt: s.dueAt, thresholdHours: crossed, overdue: left < 0 });
    }
  }
  return out;
}
