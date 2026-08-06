import { HttpError } from '../utils/http-error.js';

export function requireRoles(allowedRoles) {
  const allowedRoleSet = new Set(allowedRoles);

  return (req, res, next) => {
    if (!req.user) {
      next(new HttpError(401, 'Authentication required'));
      return;
    }

    if (!allowedRoleSet.has(req.user.role)) {
      next(new HttpError(403, 'Forbidden'));
      return;
    }

    next();
  };
}
