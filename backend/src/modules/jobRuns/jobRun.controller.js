import { runDailyJob } from './jobRun.service.js';

export async function createJobRun(_req, res) {
  // 200, not 201: a job run is not a stored resource with its own URL.
  res.json({ data: await runDailyJob() });
}
