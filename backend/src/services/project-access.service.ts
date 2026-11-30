import { AppDataSource } from '../database/data-source'
import { Project } from '../entities/Project'
import { ProjectMember } from '../entities/ProjectMember'
import { UserRole } from '../entities/User'
import { AppError } from '../errors/AppError'
import type { Actor } from '../types/auth'

export function canManageProject(project: Project, actor: Actor): boolean {
    return actor.role === UserRole.ADMIN || project.gerenteId === actor.userId
}

export function accessibleProjects(actor: Actor) {
    const query = AppDataSource.getRepository(Project)
        .createQueryBuilder('project')
        .innerJoinAndSelect('project.gerente', 'gerente')
        .leftJoinAndMapOne(
            'project.currentMembership',
            ProjectMember,
            'member',
            'member.projetoId = project.id AND member.usuarioId = :userId',
            { userId: actor.userId },
        )

    if (actor.role !== UserRole.ADMIN) {
        query.andWhere('(project.gerenteId = :userId OR member.id IS NOT NULL)')
    }
    return query
}

export async function getAccessibleProject(projectId: number, actor: Actor): Promise<Project> {
    const project = await accessibleProjects(actor).andWhere('project.id = :projectId', { projectId }).getOne()
    if (!project) throw new AppError('Projeto não encontrado.', 404)
    return project
}

export async function requireProjectManager(projectId: number, actor: Actor): Promise<Project> {
    const project = await getAccessibleProject(projectId, actor)

    if (!canManageProject(project, actor)) {
        throw new AppError('Apenas o gerente do projeto ou um administrador pode executar esta ação.', 403)
    }

    return project
}
