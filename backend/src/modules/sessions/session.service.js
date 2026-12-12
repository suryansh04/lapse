import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { User } from '../users/user.model.js';

// Unknown emails still pay for a bcrypt compare, so timing can't reveal which accounts exist.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('dummy-password-for-timing', 12);

export function signToken(userId) {
  return jwt.sign({}, env.JWT_SECRET, { subject: userId, expiresIn: env.JWT_EXPIRES_IN });
}

export async function createSession({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);

  if (!user || !passwordMatches || !user.isActive) {
    throw ApiError.unauthenticated('Email or password is wrong');
  }

  return { token: signToken(user.id), user };
}
