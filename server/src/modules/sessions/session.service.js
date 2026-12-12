import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import { User } from '../users/user.model.js';

// Compared against when the email is unknown, so the response time does not reveal
// which emails have accounts.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('dummy-password-for-timing', 12);

export function signToken(userId) {
  return jwt.sign({}, env.JWT_SECRET, { subject: userId, expiresIn: env.JWT_EXPIRES_IN });
}

export async function createSession({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);

  // One message for every failure, so it does not reveal which part was wrong.
  if (!user || !passwordMatches || !user.isActive) {
    throw ApiError.unauthenticated('Email or password is wrong');
  }

  return { token: signToken(user.id), user };
}
