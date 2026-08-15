import { Router } from 'express';
import { InMemoryUserRepository }  from '../repositories/user.repository.inmemory';
import { UserService }             from '../services/user.service';
import { UserController }          from '../controllers/user.controller';
import { validate }                from '../middleware/validate.middleware';
import {
  createUserSchema,
  updateUserSchema,
  idParamSchema,
} from '../schemas/user.schemas';

// ── Dependency wiring ─────────────────────────────────────────────────────────
// To swap to Postgres: replace InMemoryUserRepository with a PgUserRepository
// that implements IUserRepository. Nothing else changes.
const repo       = new InMemoryUserRepository();
const service    = new UserService(repo);
const controller = new UserController(service);

const userRouter = Router();

userRouter.get(   '/',     controller.getAll);
userRouter.get(   '/:id',  validate(idParamSchema),    controller.getById);
userRouter.post(  '/',     validate(createUserSchema),  controller.create);
userRouter.patch( '/:id',  validate(updateUserSchema),  controller.update);
userRouter.delete('/:id',  validate(idParamSchema),     controller.delete);

export { userRouter };
