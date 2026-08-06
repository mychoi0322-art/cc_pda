import { HttpError } from '../utils/http-error.js';

export function createAuthenticate(authService) {
  return async (req, res, next) => {
    try {
      const authorization = req.get('authorization') ?? '';
      const [scheme, token] = authorization.split(' ');

      if (scheme !== 'Bearer' || !token) {
        throw new HttpError(401, 'Authentication required');
      }

      req.user = await authService.authenticate(token);
      next();
    } catch (error) {
      next(error);
    }
  };
}
