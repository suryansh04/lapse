export const dailyJobKey = () => `daily-${new Date().toISOString().slice(0, 10)}`;
