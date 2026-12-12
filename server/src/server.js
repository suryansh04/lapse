import { app } from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';

await connectDatabase(env.MONGODB_URI);

const server = app.listen(env.PORT, () => {
  console.log(`Lapse API listening on port ${env.PORT}`);
});

// Render sends SIGTERM on deploy; finish open requests before closing the DB.
function shutDown(signal) {
  console.log(`${signal} received, shutting down`);
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
}

process.on('SIGTERM', shutDown);
process.on('SIGINT', shutDown);
