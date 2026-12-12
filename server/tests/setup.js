import './testEnv.js';
import { after, before, beforeEach } from 'node:test';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import supertest from 'supertest';
import { app } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { signToken } from '../src/modules/sessions/session.service.js';
import { createUser } from '../src/modules/users/user.service.js';

export const api = supertest(app);

// Call once at the top of each test file: one in-memory DB per file, emptied before each test.
export function useTestDatabase() {
  let mongoServer;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDatabase(mongoServer.getUri());
  });

  beforeEach(async () => {
    const collections = Object.values(mongoose.connection.collections);
    await Promise.all(collections.map((collection) => collection.deleteMany({})));
  });

  after(async () => {
    await disconnectDatabase();
    await mongoServer.stop();
  });
}

let userCounter = 0;

export async function createTestUser(overrides = {}) {
  userCounter += 1;
  const user = await createUser({
    name: `Test User ${userCounter}`,
    email: `user${userCounter}@example.com`,
    password: 'password123',
    role: 'member',
    ...overrides,
  });
  return { user, token: signToken(user.id), password: overrides.password ?? 'password123' };
}

export const authHeader = (token) => ({ Authorization: `Bearer ${token}` });
