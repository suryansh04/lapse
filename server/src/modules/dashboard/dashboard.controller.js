import { getDashboardSummary } from './dashboard.service.js';

export async function getDashboard(_req, res) {
  res.json({ data: await getDashboardSummary() });
}
