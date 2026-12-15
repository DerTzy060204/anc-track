import type { Request, Response, NextFunction } from 'express';
import type { ZodSchema } from 'zod';
import { HttpError } from '../http.js';

export function validateBody<T>(schema: ZodSchema<T>) {
  return (request: Request, _response: Response, next: NextFunction) => {
    const result = schema.safeParse(request.body);
    if (!result.success) {
      next(new HttpError(400, result.error.issues.map((issue) => issue.message).join('; '), 'validation_error'));
      return;
    }
    request.body = result.data;
    next();
  };
}
