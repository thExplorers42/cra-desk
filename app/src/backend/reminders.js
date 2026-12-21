// Hourly reminders for notification stages that are due within 6 hours, within 1 hour,
// or overdue. A reminder is an internal comment that mentions the SRP representatives
// (Jira then notifies them). Only people chosen on the admin page are mentioned.
import { getConfig, getReporting, setReporting, getCaseDoc } from './store.js';
import { saveCase } from './cases.js';
import { addComment, adf } from './jira.js';
import { remindersDue, describeTimeLeft } from '../engine/deadlines.js';
import { addTrail, statusText } from '../engine/casework.js';
import { formatDateTime } from '../engine/drafts.js';

export async function runReminders({ now = new Date() } = {}) {
  const cfg = await getConfig();
  if (!cfg.setupDone) return { sent: 0, cases: 0 };
  const org = cfg.organisation || {};
  const tz = org.timeZone || 'UTC';
  const list = await getReporting();
  const keep = [];
  let sent = 0;
  for (const ref of list) {
    const doc = await getCaseDoc(ref.id);
    if (!doc || doc.closedAt || !(doc.notifications || []).length) continue;
    keep.push(ref);
    const notifications = doc.notifications.map((n) => ({ ...n, fixAvailableAt: doc.fixes && doc.fixes[n.productName] ? doc.fixes[n.productName].availableAt : null }));
    const due = remindersDue(notifications, { now, timeZone: tz, sent: doc.reminders || [] });
    if (!due.length) {
      // Keep the status text current ("due" becomes "overdue") without a reminder.
      if (statusText(doc, { timeZone: tz, now }) !== doc.statusText) await saveCase(cfg, ref, doc);
      continue;
    }
    for (const r of due) {
      const n = doc.notifications.find((x) => x.id === r.notificationId);
      const left = describeTimeLeft(r.dueAt, now);
      const people = [org.primaryRep, r.thresholdHours <= 1 ? org.backupRep : null].filter(Boolean);
      const body = adf.doc(adf.p(
        adf.strong(r.overdue ? 'Overdue: ' : 'Reminder: '),
        `the ${r.label.toLowerCase()} for ${n ? n.productName : 'this case'} ${r.overdue ? `was due ${formatDateTime(r.dueAt, tz)} (${left.text})` : `is due ${formatDateTime(r.dueAt, tz)} (${left.text})`}. `,
        'Submit it on the ENISA Single Reporting Platform, then record it in the CRA case panel. ',
        ...people.flatMap((id) => [adf.mention(id), ' ']),
      ));
      await addComment(ref.key, body).catch((e) => console.warn(`reminder comment on ${ref.key}: ${e.message}`));
      addTrail(doc, null, `Reminder: ${r.label.toLowerCase()} for ${n ? n.productName : 'the case'} ${r.overdue ? 'overdue' : `due in ${left.text.replace(/ left$/, '')}`}${people.length ? '; representatives notified' : '; no representative is set on the admin page'}.`);
      sent += 1;
    }
    doc.reminders = [...(doc.reminders || []), ...due.map((r) => r.key)].slice(-300);
    await saveCase(cfg, ref, doc);
  }
  const dropped = list.filter((r) => !keep.includes(r));
  if (dropped.length) {
    const current = await getReporting();
    await setReporting(current.filter((r) => !dropped.some((d) => d.id === r.id)));
  }
  return { sent, cases: keep.length };
}
