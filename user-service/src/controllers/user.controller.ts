import { Request, Response, NextFunction } from 'express';
import { UserService } from '../services/user.service';

/**
 * UserController — thin HTTP adapter layer.
 * Parses request, calls service, formats response.
 * No business logic lives here.
 * Arrow-function properties bind `this` automatically (safe with Express).
 */
export class UserController {
  constructor(private readonly service: UserService) {}

  getAll = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const users = await this.service.findAll();
      res.status(200).json({ data: users, total: users.length });
    } catch (err) { next(err); }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await this.service.findById(req.params['id'] as string);
      res.status(200).json({ data: user });
    } catch (err) { next(err); }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await this.service.create(req.body as { name: string; email: string });
      res.status(201).json({ data: user });
    } catch (err) { next(err); }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await this.service.update(
        req.params['id'] as string,
        req.body as { name?: string; email?: string },
      );
      res.status(200).json({ data: user });
    } catch (err) { next(err); }
  };

  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.service.delete(req.params['id'] as string);
      res.status(204).send();
    } catch (err) { next(err); }
  };
}
