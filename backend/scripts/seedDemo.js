import { randomBytes } from 'node:crypto';
import { env } from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { Item } from '../src/modules/items/item.model.js';
import { createItem, renewItem } from '../src/modules/items/item.service.js';
import { User } from '../src/modules/users/user.model.js';
import { createUser } from '../src/modules/users/user.service.js';

// Sample data for a demo deploy, so evaluators don't land on an empty dashboard.
// Run seed:admin first; the admin becomes the creator and an owner.

const endOfDayIn = (days) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(23, 59, 59, 999);
  return date;
};

// Owners only: random passwords and no emails, so nobody can log in as them
// and alerts never go to these made-up addresses.
async function createOwner(name, email) {
  const password = randomBytes(24).toString('hex');
  const user = await createUser({ name, email, password, role: 'member' });
  return User.findByIdAndUpdate(user.id, { emailAlerts: false }, { returnDocument: 'after' });
}

await connectDatabase(env.MONGODB_URI);

try {
  const admin = await User.findOne({ role: 'admin', isActive: true }).sort({ createdAt: 1 });
  if (!admin) {
    console.error('No admin found. Run npm run seed:admin first.');
    process.exitCode = 1;
  } else if (await Item.exists({})) {
    console.log('Items already exist. Nothing to do.');
  } else {
    const rahul = await createOwner('Rahul Verma', 'rahul.verma@example.com');
    const ana = await createOwner('Ana Costa', 'ana.costa@example.com');

    const samples = [
      ['Old API certificate', 'ssl_certificate', 'old-api.example.com', "Let's Encrypt", -3, rahul],
      ['API certificate', 'ssl_certificate', 'api.example.com', "Let's Encrypt", 2, admin],
      ['Stripe live key', 'api_key', 'sk_live_…4f2a', 'Stripe', 5, null],
      ['Figma Organization', 'license', 'FIG-ORG-2231', 'Figma', 22, ana],
      ['AWS Activate credits', 'cloud_credit', 'aws-acct-7781', 'AWS', 47, rahul],
      ['GitHub Team', 'license', 'gh-team-acme', 'GitHub', 60, ana],
      ['Sentry ingest key', 'api_key', 'sentry-ingest', 'Sentry', 83, admin],
      ['example.com', 'domain', 'example.com', 'Namecheap', 12, admin],
    ];

    const items = [];
    for (const [name, type, identifier, provider, days, owner] of samples) {
      const fields = { name, type, identifier, provider, expiresAt: endOfDayIn(days) };
      items.push(await createItem({ ...fields, owner: owner?.id ?? null }, admin));
    }

    const domain = items.at(-1);
    await renewItem({
      itemId: domain.id,
      newExpiresAt: endOfDayIn(377),
      note: 'Renewed for 1 year. Order 4471',
      actor: admin,
      expectedVersion: domain.version,
    });

    console.log(`Added ${items.length} items and 2 owners.`);
  }
} finally {
  await disconnectDatabase();
}
