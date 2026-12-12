import * as sessionService from './session.service.js';

export async function createSession(req, res) {
  const session = await sessionService.createSession(req.validated.body);
  res.status(201).json({ data: session });
}
