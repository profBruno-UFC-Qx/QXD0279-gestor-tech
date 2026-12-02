import type { NextFunction, Request, Response } from 'express'
import type { UserRole } from '../entities/User'
import { AppError } from '../errors/AppError'
import { getSession } from '../services/auth.service'

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
    const authorization = req.header('authorization')
    const [scheme, token] = authorization?.split(' ') ?? []

    if (scheme !== 'Bearer' || !token) {
        next(new AppError('Token de autenticação não informado.', 401))
        return
    }

    try {
        req.auth = await getSession(token)
        res.setHeader('Cache-Control', 'no-store')
        next()
    } catch (error: unknown) {
        next(error)
    }
}

export function authorizeRoles(...roles: UserRole[]) {
    return (req: Request, _res: Response, next: NextFunction): void => {
        if (!req.auth || !roles.includes(req.auth.role)) {
            next(new AppError('Você não possui permissão para executar esta ação.', 403))
            return
        }

        next()
    }
}
