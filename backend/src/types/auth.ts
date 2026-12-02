import type { UserRole } from '../entities/User'

export interface Actor {
    userId: number
    role: UserRole
}

export interface AuthenticatedSession extends Actor {
    tokenDigest: string
    expiresAt: number
}
