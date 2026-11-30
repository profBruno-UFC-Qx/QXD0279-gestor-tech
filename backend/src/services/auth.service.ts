import { createHash, randomUUID } from 'node:crypto'
import { hash, compare, truncates } from 'bcryptjs'
import jwt, { type JwtPayload, type SignOptions } from 'jsonwebtoken'
import { LessThanOrEqual } from 'typeorm'

import { env } from '../config/env'
import { AppDataSource } from '../database/data-source'
import { User, UserRole } from '../entities/User'
import { RevokedToken } from '../entities/RevokedToken'
import { AppError } from '../errors/AppError'
import type { AuthenticatedSession } from '../types/auth'

export interface RegisterInput {
    nome: string
    email: string
    senha: string
}

export interface LoginInput {
    email: string
    senha: string
}

export interface PublicUser {
    id: number
    nome: string
    email: string
    role: UserRole
}

export interface AuthResponse {
    token: string
    user: PublicUser
}

function userRepository() {
    return AppDataSource.getRepository(User)
}

function normalizeEmail(email: string): string {
    return email.trim().toLowerCase()
}

function toPublicUser(user: User): PublicUser {
    return {
        id: user.id,
        nome: user.nome,
        email: user.email,
        role: user.role,
    }
}

function createToken(user: User): string {
    const options: SignOptions = {
        subject: String(user.id),
        jwtid: randomUUID(),
        algorithm: 'HS256',
        expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
    }

    return jwt.sign({ role: user.role }, env.jwtSecret, options)
}

export async function getSession(token: string): Promise<AuthenticatedSession> {
    const invalidToken = () => new AppError('Token inválido, expirado ou encerrado.', 401)
    let payload: string | JwtPayload
    try {
        payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] })
    } catch {
        throw invalidToken()
    }

    if (typeof payload !== 'object' || typeof payload.exp !== 'number') throw invalidToken()
    const userId = Number(payload.sub)
    if (!Number.isSafeInteger(userId) || userId <= 0) throw invalidToken()

    const tokenDigest = createHash('sha256').update(token).digest('hex')
    const revoked = await AppDataSource.getRepository(RevokedToken).existsBy({ digest: tokenDigest })
    const user = await userRepository().findOne({ where: { id: userId }, select: { id: true, role: true } })
    if (revoked || !user) throw invalidToken()
    return { userId, role: user.role, tokenDigest, expiresAt: payload.exp }
}

export async function revokeSession(session: AuthenticatedSession): Promise<void> {
    const repository = AppDataSource.getRepository(RevokedToken)
    await repository.delete({ expiresAt: LessThanOrEqual(Math.floor(Date.now() / 1000)) })
    await repository.upsert({ digest: session.tokenDigest, expiresAt: session.expiresAt }, ['digest'])
}

export async function register(input: RegisterInput): Promise<AuthResponse> {
    const repository = userRepository()
    const email = normalizeEmail(input.email)
    const existingUser = await repository.findOne({ where: { email } })

    if (existingUser) throw new AppError('Já existe uma conta com este e-mail.', 409)

    const user = repository.create({
        nome: input.nome.trim(),
        email,
        senhaHash: await hash(input.senha, 12),
        role: UserRole.USER,
    })

    await repository.save(user)

    return {
        token: createToken(user),
        user: toPublicUser(user),
    }
}

export async function login(input: LoginInput): Promise<AuthResponse> {
    const email = normalizeEmail(input.email)
    const user = await userRepository()
        .createQueryBuilder('user')
        .addSelect('user.senhaHash')
        .where('LOWER(user.email) = :email', { email })
        .getOne()

    if (!user || !(await compare(input.senha, user.senhaHash))) {
        throw new AppError('E-mail ou senha inválidos.', 401)
    }

    return {
        token: createToken(user),
        user: toPublicUser(user),
    }
}

export async function getCurrentUser(userId: number): Promise<PublicUser> {
    const user = await userRepository().findOne({ where: { id: userId } })
    if (!user) throw new AppError('Usuário não encontrado.', 401)
    return toPublicUser(user)
}

export async function listUsers(): Promise<PublicUser[]> {
    const users = await userRepository().find({ order: { nome: 'ASC', id: 'ASC' } })
    return users.map(toPublicUser)
}

export async function seedAdminFromEnvironment(): Promise<boolean> {
    const { name, email, password } = env.admin
    if (!name || !email || !password) return false
    if (password.length < 8 || truncates(password)) {
        throw new Error('ADMIN_PASSWORD deve possuir pelo menos 8 caracteres e no máximo 72 bytes.')
    }

    const repository = userRepository()
    const existingUser = await repository.findOne({ where: { email } })

    if (existingUser) {
        if (existingUser.role !== UserRole.ADMIN) {
            throw new Error('ADMIN_EMAIL já pertence a uma conta comum. Configure um e-mail exclusivo para o administrador.')
        }
        return false
    }

    const admin = repository.create({
        nome: name,
        email,
        senhaHash: await hash(password, 12),
        role: UserRole.ADMIN,
    })
    await repository.save(admin)
    return true
}
