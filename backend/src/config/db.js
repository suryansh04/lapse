import mongoose from 'mongoose';

export async function connectDatabase(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  // The unique indexes have to exist before the first write.
  await mongoose.connection.syncIndexes();
}

export function disconnectDatabase() {
  return mongoose.disconnect();
}
