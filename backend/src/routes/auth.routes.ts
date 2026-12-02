import { Router } from 'express'

import * as authController from '../controllers/auth.controller'
import { authenticate } from '../middlewares/auth.middleware'

export const authRouter = Router()

authRouter.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    next()
})
authRouter.post('/register', authController.register)
authRouter.post('/login', authController.login)
authRouter.get('/me', authenticate, authController.me)
authRouter.post('/logout', authenticate, authController.logout)
