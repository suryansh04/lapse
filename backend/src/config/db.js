import mongoose from 'mongoose';

export async function connectDatabase(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  // Build indexes now, so a duplicate-key rule never waits on a background build.
  await mongoose.connection.syncIndexes();
}

export function disconnectDatabase() {
  return mongoose.disconnect();
}
