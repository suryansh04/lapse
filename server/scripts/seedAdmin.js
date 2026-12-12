import { env } from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { User } from '../src/modules/users/user.model.js';
import { createUserSchema } from '../src/modules/users/user.schemas.js';
import { createUser } from '../src/modules/users/user.service.js';

// Creates the first admin from ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in .env.
// Public sign-up does not exist, so this is the only way to create the first account.
const input = createUserSchema.safeParse({
  name: process.env.ADMIN_NAME,
  email: process.env.ADMIN_EMAIL,
  password: process.env.ADMIN_PASSWORD,
  role: 'admin',
});

if (!input.success) {
  console.error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD (min 8 characters) in .env');
  process.exit(1);
}

await connectDatabase(env.MONGODB_URI);

try {
  if (await User.exists({ role: 'admin' })) {
    console.log('An admin already exists. Nothing to do.');
  } else {
    const admin = await createUser(input.data);
    console.log(`Admin created: ${admin.email}`);
  }
} finally {
  await disconnectDatabase();
}
