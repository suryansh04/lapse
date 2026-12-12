// One key per UTC day ("daily-2026-12-12"), shared by the job's idempotency and rate limit.
export const dailyJobKey = () => `daily-${new Date().toISOString().slice(0, 10)}`;
