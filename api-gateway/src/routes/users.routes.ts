import { Router } from 'express';
import { UsersController } from '../controllers/users.controller';

const usersRouter = Router();
const controller  = new UsersController();

usersRouter.get(   '/',    controller.getAll);
usersRouter.get(   '/:id', controller.getById);
usersRouter.post(  '/',    controller.create);
usersRouter.patch( '/:id', controller.update);
usersRouter.delete('/:id', controller.delete);

export { usersRouter };
