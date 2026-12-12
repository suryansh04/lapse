import { runDailyJob } from './jobRun.service.js';

export async function createJobRun(_req, res) {
  res.status(201).json({ data: await runDailyJob() });
}
