import { sendEmail } from '../../lib/mailer.js';
import { logActivity } from '../activities/activity.service.js';
import { Item } from '../items/item.model.js';
import { DAY_MS } from '../items/item.status.js';
import { Notification } from '../notifications/notification.model.js';
import { lookupCertificate } from '../sslCertificates/sslCertificate.service.js';
import { User } from '../users/user.model.js';

const MAX_ALERT_DAYS = 365;
const SSL_CHECKS_AT_ONCE = 5;
const EMAIL_RETRY_DAYS = 7;

async function inBatches(values, batchSize, task) {
  for (let start = 0; start < values.length; start += batchSize) {
    await Promise.all(values.slice(start, start + batchSize).map(task));
  }
}

async function refreshSslCertificates(now, checkCertificate) {
  const items = await Item.find({
    archivedAt: null,
    type: 'ssl_certificate',
    'autoCheck.enabled': true,
    identifier: { $type: 'string' },
  });
  const summary = { checked: items.length, updated: 0, failed: 0 };

  await inBatches(items, SSL_CHECKS_AT_ONCE, async (item) => {
    const update = { 'autoCheck.lastCheckedAt': now, 'autoCheck.lastError': null };
    try {
      const validTo = new Date((await checkCertificate(item.identifier)).validTo);
      const dateChanged = validTo.getTime() !== item.expiresAt.getTime();
      if (dateChanged) update.expiresAt = validTo;

      await Item.updateOne({ _id: item._id }, { $set: update, $inc: { version: 1 } });
      if (dateChanged) {
        summary.updated += 1;
        await logActivity({
          itemId: item._id,
          action: 'auto_detected',
          changes: { expiresAt: { from: item.expiresAt, to: validTo } },
        });
      }
    } catch (err) {
      summary.failed += 1;
      update['autoCheck.lastError'] = err.message;
      await Item.updateOne({ _id: item._id }, { $set: update, $inc: { version: 1 } });
    }
  });

  return summary;
}

// The most urgent alert level the item has reached, or null if none yet.
// An item added 3 days before expiry gets one 7-day alert, not a 30-day and a 7-day alert.
export function findDueThreshold(item, now) {
  const daysLeft = (item.expiresAt.getTime() - now.getTime()) / DAY_MS;
  if (daysLeft < 0) return 0;
  const reached = item.alertDays.filter((days) => daysLeft <= days);
  return reached.length > 0 ? Math.min(...reached) : null;
}

async function createDueNotifications(now) {
  const items = await Item.find({
    archivedAt: null,
    expiresAt: { $lte: new Date(now.getTime() + MAX_ALERT_DAYS * DAY_MS) },
  }).select('owner expiresAt alertDays');

  const ownerIds = [
    ...new Set(items.filter((item) => item.owner).map((item) => String(item.owner))),
  ];
  const [activeOwners, admins] = await Promise.all([
    User.find({ _id: { $in: ownerIds }, isActive: true }).select('_id'),
    User.find({ role: 'admin', isActive: true }).select('_id'),
  ]);
  const activeOwnerIds = new Set(activeOwners.map((user) => user.id));
  const adminIds = admins.map((user) => user.id);

  const operations = [];
  for (const item of items) {
    const threshold = findDueThreshold(item, now);
    if (threshold === null) continue;

    // Unowned items alert every admin, so nothing falls through the cracks.
    const ownerId = item.owner && String(item.owner);
    const recipients = activeOwnerIds.has(ownerId) ? [ownerId] : adminIds;

    for (const userId of recipients) {
      const key = { user: userId, item: item._id, threshold, itemExpiresAt: item.expiresAt };
      operations.push({
        updateOne: {
          filter: key,
          // The unique index plus $setOnInsert makes a second run on the same day a no-op.
          update: { $setOnInsert: { ...key, readAt: null, emailedAt: null, createdAt: now } },
          upsert: true,
          timestamps: false,
        },
      });
    }
  }

  if (operations.length === 0) return 0;
  const result = await Notification.bulkWrite(operations, { ordered: false });
  return result.upsertedCount;
}

function describeAlert(notification) {
  const { item, threshold } = notification;
  const date = item.expiresAt.toISOString().slice(0, 10);
  const label = item.identifier ? `${item.name} (${item.identifier})` : item.name;
  const subject =
    threshold === 0 ? `${label} has expired` : `${label} expires in ${threshold} days or less`;
  return { subject, text: `${subject}.\n\nExpiry date: ${date}\nType: ${item.type}\n` };
}

async function sendPendingEmails(now, sendAlertEmail) {
  const pending = await Notification.find({
    emailedAt: null,
    createdAt: { $gte: new Date(now.getTime() - EMAIL_RETRY_DAYS * DAY_MS) },
  })
    .populate('user', 'email isActive emailAlerts')
    .populate('item', 'name type identifier expiresAt archivedAt');

  const summary = { sent: 0, skipped: 0, failed: 0 };
  // An alert for an old expiry date is out of date once the item is renewed.
  const deliverable = pending.filter(
    ({ user, item, itemExpiresAt }) =>
      user?.isActive &&
      user.emailAlerts &&
      item &&
      !item.archivedAt &&
      item.expiresAt.getTime() === itemExpiresAt.getTime(),
  );

  for (const notification of deliverable) {
    try {
      const { sent } = await sendAlertEmail({
        to: notification.user.email,
        ...describeAlert(notification),
      });
      if (!sent) {
        summary.skipped += 1;
        continue;
      }
      await Notification.updateOne({ _id: notification._id }, { emailedAt: new Date() });
      summary.sent += 1;
    } catch (err) {
      // Left with emailedAt null, so the next daily run tries again.
      summary.failed += 1;
      console.error(`Alert email failed for notification ${notification.id}`, err.message);
    }
  }
  return summary;
}

// checkCertificate and sendAlertEmail are parameters so tests can run the job without
// the internet or an email server.
export async function runDailyJob({
  now = new Date(),
  checkCertificate = lookupCertificate,
  sendAlertEmail = sendEmail,
} = {}) {
  const ssl = await refreshSslCertificates(now, checkCertificate);
  const notificationsCreated = await createDueNotifications(now);
  const emails = await sendPendingEmails(now, sendAlertEmail);
  return { ranAt: now.toISOString(), ssl, notificationsCreated, emails };
}
