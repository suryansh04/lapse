import { runDailyJob } from './jobRun.service.js';

export async function createJobRun(_req, res) {
  res.json({ data: await runDailyJob() });
}
