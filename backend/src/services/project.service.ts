import { AppDataSource } from '../database/data-source'
import { Project, ProjectStatus } from '../entities/Project'
import { AppError } from '../errors/AppError'
import type { Actor } from '../types/auth'
import { accessibleProjects, canManageProject, getAccessibleProject, requireProjectManager } from './project-access.service'

export interface ProjectInput {
    nome: string
    descricao: string
    dataInicio: string
    dataFim: string
    status: ProjectStatus
}

type ProjectRole = 'GERENTE' | 'MEMBRO' | 'ADMIN'

export interface ProjectListInput {
    page: number
    limit: number
    status?: ProjectStatus
    search?: string
    role?: ProjectRole
}

interface ProjectResponse {
    id: number
    nome: string
    descricao: string
    dataInicio: string
    dataFim: string
    status: ProjectStatus
    gerenteId: number
    gerente: {
        id: number
        nome: string
    }
    papelAtual: ProjectRole
    podeGerenciar: boolean
}

function toProjectResponse(project: Project, actor: Actor): ProjectResponse {
    let papelAtual: ProjectRole = 'ADMIN'
    if (project.gerenteId === actor.userId) papelAtual = 'GERENTE'
    else if (project.currentMembership) papelAtual = 'MEMBRO'

    return {
        id: project.id,
        nome: project.nome,
        descricao: project.descricao,
        dataInicio: project.dataInicio,
        dataFim: project.dataFim,
        status: project.status,
        gerenteId: project.gerenteId,
        gerente: {
            id: project.gerente.id,
            nome: project.gerente.nome,
        },
        papelAtual,
        podeGerenciar: canManageProject(project, actor),
    }
}

function normalizedInput(input: ProjectInput): ProjectInput {
    return {
        ...input,
        nome: input.nome.trim(),
        descricao: input.descricao.trim(),
    }
}

export async function listProjects(actor: Actor, { page, limit, status, search, role }: ProjectListInput) {
    const query = accessibleProjects(actor)
    if (status) query.andWhere('project.status = :status', { status })
    if (search) {
        query.andWhere('INSTR(project_lower(project.nome), project_lower(:search)) > 0', { search })
    }
    if (role === 'GERENTE') query.andWhere('project.gerenteId = :userId')
    if (role === 'MEMBRO') query.andWhere('member.id IS NOT NULL')
    if (role === 'ADMIN') query.andWhere('project.gerenteId <> :userId AND member.id IS NULL')

    const [projects, total] = await query
        .orderBy('project.createdAt', 'DESC')
        .addOrderBy('project.id', 'DESC')
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount()

    return { items: projects.map((project) => toProjectResponse(project, actor)), page, limit, total, totalPages: Math.ceil(total / limit) }
}

export async function createProject(input: ProjectInput, actor: Actor): Promise<ProjectResponse> {
    const repository = AppDataSource.getRepository(Project)
    const project = repository.create({
        ...normalizedInput(input),
        gerenteId: actor.userId,
    })

    await repository.save(project)
    const savedProject = await repository.findOneOrFail({
        where: { id: project.id },
        relations: { gerente: true },
    })

    return toProjectResponse(savedProject, actor)
}

export async function getProject(projectId: number, actor: Actor): Promise<ProjectResponse> {
    const project = await getAccessibleProject(projectId, actor)
    return toProjectResponse(project, actor)
}

export async function updateProject(
    projectId: number,
    input: ProjectInput,
    actor: Actor,
): Promise<ProjectResponse> {
    const project = await requireProjectManager(projectId, actor)
    const values = normalizedInput(input)
    const result = await AppDataSource.getRepository(Project).update(projectId, values)
    if (!result.affected) throw new AppError('Projeto não encontrado.', 404)
    return toProjectResponse(Object.assign(project, values), actor)
}

export async function deleteProject(projectId: number, actor: Actor): Promise<void> {
    await requireProjectManager(projectId, actor)
    const result = await AppDataSource.getRepository(Project).delete(projectId)
    if (!result.affected) throw new AppError('Projeto não encontrado.', 404)
}
