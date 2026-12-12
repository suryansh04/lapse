import * as sessionService from './session.service.js';

export async function createSession(req, res) {
  const session = await sessionService.createSession(req.validated.body);
  // 200, not 201: a token is not a stored resource with its own URL.
  res.json({ data: session });
}
