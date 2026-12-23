import jwt from 'jsonwebtoken';
import { ApiError } from '../utils/errors.js';

export function requireAuth(request, response, next) {
  const authorization = request.get('authorization') || '';
  const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
  if (!tokenMatch) return next(new ApiError(401, 'Authentication required.'));

  try {
    const payload = jwt.verify(tokenMatch[1], process.env.JWT_SECRET);
    if (!Number.isInteger(payload.id)) return next(new ApiError(401, 'Authentication required.'));
    request.user = { id: payload.id };
    return next();
  } catch {
    return next(new ApiError(401, 'Authentication required.'));
  }
}
