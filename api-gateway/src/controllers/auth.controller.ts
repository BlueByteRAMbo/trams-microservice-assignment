import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { config } from '../config/env';
import { callDownstream } from '../http/downstream.client';
import { UnauthorizedError, ValidationError } from '../errors/app.errors';

const loginSchema = z.object({
  email: z.string().email('email must be a valid email address'),
});

const registerSchema = z.object({
  name:  z.string().min(1, 'name is required').max(100, 'name too long'),
  email: z.string().email('email must be a valid email address'),
});

interface UserRecord { id: string; email: string; name: string }
interface UserListResponse { data: UserRecord[] }
interface UserCreateResponse { data: UserRecord }

export class AuthController {
  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError(parsed.error.errors.map((e) => e.message).join('; '));
      }

      const { email } = parsed.data;

      const result = await callDownstream(
        { url: `${config.USER_SERVICE_URL}/api/users`, method: 'GET' },
        req.requestId,
      );

      const users = (result.data as UserListResponse).data ?? [];
      const user = users.find((u) => u.email === email.toLowerCase());

      if (!user) {
        throw new UnauthorizedError('No account found with that email address. Please use POST /auth/register first.');
      }

      const token = jwt.sign(
        { sub: user.id, email: user.email },
        config.JWT_SECRET,
        { expiresIn: '1h' },
      );

      res.status(200).json({ data: { token, expiresIn: 3600 } });
    } catch (err) { next(err); }
  };

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError(parsed.error.errors.map((e) => e.message).join('; '));
      }

      const result = await callDownstream(
        {
          url: `${config.USER_SERVICE_URL}/api/users`,
          method: 'POST',
          data: parsed.data,
        },
        req.requestId,
      );

      if (result.status >= 400) {
        res.status(result.status).json(result.data);
        return;
      }

      const created = (result.data as UserCreateResponse).data;
      const token = jwt.sign(
        { sub: created.id, email: created.email },
        config.JWT_SECRET,
        { expiresIn: '1h' },
      );

      res.status(201).json({ data: { user: created, token, expiresIn: 3600 } });
    } catch (err) { next(err); }
  };
}
