import { listItemActivities } from './activity.service.js';

export async function listActivities(req, res) {
  const { activities, meta } = await listItemActivities(
    req.validated.params.itemId,
    req.validated.query,
  );
  res.json({ data: activities, meta });
}
