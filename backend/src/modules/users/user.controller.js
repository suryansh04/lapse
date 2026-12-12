import * as userService from './user.service.js';

export function getMe(req, res) {
  res.json({ data: req.user });
}

export async function updateMe(req, res) {
  const user = await userService.updateOwnProfile(req.user, req.validated.body);
  res.json({ data: user });
}

export async function listUsers(req, res) {
  const { users, meta } = await userService.listUsers(req.validated.query);
  res.json({ data: users, meta });
}

export async function createUser(req, res) {
  const user = await userService.createUser(req.validated.body);
  res.status(201).location(`/api/v1/users/${user.id}`).json({ data: user });
}

export async function updateUser(req, res) {
  const user = await userService.updateUserByAdmin(
    req.user,
    req.validated.params.userId,
    req.validated.body,
  );
  res.json({ data: user });
}
