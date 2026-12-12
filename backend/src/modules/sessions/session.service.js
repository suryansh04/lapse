import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { User } from '../users/user.model.js';
import { BCRYPT_ROUNDS, hashPassword } from '../users/user.service.js';

// Unknown emails still pay for a bcrypt compare, so timing can't reveal which accounts exist.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('dummy-password-for-timing', BCRYPT_ROUNDS);

export function signToken(userId) {
  return jwt.sign({}, env.JWT_SECRET, { subject: userId, expiresIn: env.JWT_EXPIRES_IN });
}

export async function createSession({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);

  if (!user || !passwordMatches || !user.isActive) {
    throw ApiError.unauthenticated('Email or password is wrong');
  }

  // Hashes made with an older cost are upgraded once, while we still have the password.
  if (bcrypt.getRounds(user.passwordHash) !== BCRYPT_ROUNDS) {
    user.passwordHash = await hashPassword(password);
    await user.save();
  }

  return { token: signToken(user.id), user };
}
