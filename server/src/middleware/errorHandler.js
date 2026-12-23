import { ApiError } from '../utils/errors.js';

export function notFoundHandler(request, response, next) {
  next(new ApiError(404, 'Route not found.'));
}

export function errorHandler(error, request, response, next) {
  if (response.headersSent) return next(error);
  if (error instanceof ApiError) return response.status(error.status).json({ message: error.message });
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return response.status(400).json({ message: 'Invalid JSON request body.' });
  }

  return response.status(500).json({ message: 'An unexpected server error occurred.' });
}
