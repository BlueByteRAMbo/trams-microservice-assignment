import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { ValidationError } from '../errors/app.errors';

/**
 * validate(schema)
 * Express middleware that validates req.body + req.params + req.query
 * against a Zod schema. Passes a ValidationError to next() on failure.
 */
export function validate(schema: ZodSchema) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      await schema.parseAsync({
        body:   req.body,
        params: req.params,
        query:  req.query,
      });
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const message = err.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ');
        next(new ValidationError(message));
      } else {
        next(err);
      }
    }
  };
}
