import bcrypt from 'bcryptjs';
import { ApiError } from '../../utils/ApiError.js';
import { nameCollation } from '../../utils/nameCollation.js';
import { buildPageMeta } from '../../utils/pagination.js';
import { logActivities } from '../activities/activity.service.js';
import { Item } from '../items/item.model.js';
import { User } from './user.model.js';

// 10 is the OWASP minimum; 12 took ~2.5 s per login on Render's free CPU.
export const BCRYPT_ROUNDS = 10;

export function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

async function assertEmailIsFree(email) {
  if (await User.exists({ email })) {
    throw ApiError.conflict('EMAIL_TAKEN', 'A user with this email already exists');
  }
}

export async function createUser({ name, email, password, role }) {
  await assertEmailIsFree(email);
  const passwordHash = await hashPassword(password);
  return User.create({ name, email, passwordHash, role });
}

export async function listUsers({ page, limit, isActive }) {
  const filter = isActive === undefined ? {} : { isActive };
  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ name: 1, _id: 1 })
      .collation(nameCollation)
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ]);
  return { users, meta: buildPageMeta({ page, limit, total }) };
}

export async function updateUserByAdmin(adminUser, userId, changes) {
  // Stops an admin from locking themselves out.
  const changesOwnAccess = changes.isActive !== undefined || changes.role !== undefined;
  if (adminUser.id === userId && changesOwnAccess) {
    throw ApiError.badRequest(
      'You cannot change your own role or active state',
      'SELF_UPDATE_NOT_ALLOWED',
    );
  }

  const user = await User.findByIdAndUpdate(userId, changes, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!user) throw ApiError.notFound('User not found');

  if (changes.isActive === false) await releaseOwnedItems(user.id, adminUser.id);
  return user;
}

// Unowned items alert the admins instead.
async function releaseOwnedItems(userId, actorId) {
  const ownedItems = await Item.find({ owner: userId }).select('_id');
  if (ownedItems.length === 0) return;

  await Item.updateMany({ owner: userId }, { $set: { owner: null }, $inc: { version: 1 } });
  await logActivities(
    ownedItems.map((item) => ({
      itemId: item._id,
      actorId,
      action: 'owner_changed',
      changes: { owner: { from: userId, to: null } },
    })),
  );
}

export async function updateOwnProfile(user, { name, emailAlerts, currentPassword, newPassword }) {
  if (newPassword) {
    const { passwordHash } = await User.findById(user.id).select('+passwordHash');
    if (!(await bcrypt.compare(currentPassword, passwordHash))) {
      throw ApiError.badRequest('Current password is wrong', 'INVALID_CURRENT_PASSWORD');
    }
    user.passwordHash = await hashPassword(newPassword);
  }
  if (name !== undefined) user.name = name;
  if (emailAlerts !== undefined) user.emailAlerts = emailAlerts;

  await user.save();
  return user;
}
