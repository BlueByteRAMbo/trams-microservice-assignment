import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';

const authRouter = Router();
const controller = new AuthController();

authRouter.post('/login',    controller.login);
authRouter.post('/register', controller.register);

export { authRouter };
