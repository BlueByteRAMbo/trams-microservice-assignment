import { Request, Response, NextFunction } from 'express';
import { config } from '../config/env';
import { callDownstream } from '../http/downstream.client';

const BASE = () => `${config.USER_SERVICE_URL}/api/users`;

/**
 * UsersController — proxies user CRUD to user-service.
 * Auth is enforced upstream by authMiddleware; these handlers focus only on forwarding.
 */
export class UsersController {
  getAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const r = await callDownstream({ url: BASE(), method: 'GET' }, req.requestId);
      res.status(r.status).json(r.data);
    } catch (err) { next(err); }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const r = await callDownstream({ url: `${BASE()}/${req.params['id']}`, method: 'GET' }, req.requestId);
      res.status(r.status).json(r.data);
    } catch (err) { next(err); }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const r = await callDownstream({ url: BASE(), method: 'POST', data: req.body }, req.requestId);
      res.status(r.status).json(r.data);
    } catch (err) { next(err); }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const r = await callDownstream({ url: `${BASE()}/${req.params['id']}`, method: 'PATCH', data: req.body }, req.requestId);
      res.status(r.status).json(r.data);
    } catch (err) { next(err); }
  };

  delete = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const r = await callDownstream({ url: `${BASE()}/${req.params['id']}`, method: 'DELETE' }, req.requestId);
      res.status(r.status).send(r.status === 204 ? undefined : r.data);
    } catch (err) { next(err); }
  };
}
