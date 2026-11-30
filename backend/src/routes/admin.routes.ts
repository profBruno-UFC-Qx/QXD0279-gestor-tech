import { Router } from 'express'

import { listUsers } from '../controllers/auth.controller'
import { UserRole } from '../entities/User'
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware'

export const adminRouter = Router()

adminRouter.use(authenticate, authorizeRoles(UserRole.ADMIN))
adminRouter.get('/users', listUsers)
