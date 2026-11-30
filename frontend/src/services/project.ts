import type { Project, ProjectPage, ProjectPayload, ProjectRole, ProjectStatus } from '@/types/Project'
import { apiRequest } from './api'

interface ProjectListOptions {
    page?: number
    limit?: number
    status?: ProjectStatus
    search?: string
    role?: ProjectRole
    signal?: AbortSignal
}

export function listProjectPage({ page = 1, limit = 12, status, search, role, signal }: ProjectListOptions = {}): Promise<ProjectPage> {
    const query = new URLSearchParams({ page: String(page), limit: String(limit) })
    if (status) query.set('status', status)
    if (search) query.set('search', search)
    if (role) query.set('role', role)
    return apiRequest<ProjectPage>(`/projects?${query}`, { signal })
}

export async function listProjects(): Promise<Project[]> {
    const limit = 100
    let result = await listProjectPage({ limit })
    const projects = [...result.items]
    while (result.page < result.totalPages) {
        result = await listProjectPage({ page: result.page + 1, limit })
        projects.push(...result.items)
    }
    return projects
}

export async function getProject(projectId: number): Promise<Project> {
    return apiRequest<Project>(`/projects/${projectId}`)
}

export async function createProject(data: ProjectPayload): Promise<Project> {
    return apiRequest<Project>('/projects', {
        method: 'POST',
        body: JSON.stringify(data),
    })
}

export async function updateProject(projectId: number, data: ProjectPayload): Promise<Project> {
    return apiRequest<Project>(`/projects/${projectId}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    })
}

export async function deleteProject(projectId: number): Promise<void> {
    await apiRequest<void>(`/projects/${projectId}`, { method: 'DELETE' })
}
