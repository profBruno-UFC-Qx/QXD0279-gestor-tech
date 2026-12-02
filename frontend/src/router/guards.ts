import type { NavigationGuard } from 'vue-router'
import { toast } from 'vue-sonner'

import { ApiError } from '@/services/api'
import { getProject } from '@/services/project'
import { useAuthStore } from '@/stores/auth.store'

export const authGuard: NavigationGuard = async (to) => {
    if (!to.meta.requiresAuth) return true

    const authStore = useAuthStore()
    if (!await authStore.restoreSession()) return { name: 'login' }
    if (to.meta.adminOnly && authStore.user?.role !== 'ADMIN') {
        toast.error('Esta área é exclusiva para administradores.')
        return { name: 'dashboard' }
    }

    if (to.name !== 'project-edit') return true
    const projectId = Number(to.params.projectId)
    try {
        const project = await getProject(projectId)
        if (!project.podeGerenciar) {
            toast.error('Você não tem permissão para editar este projeto.')
            return { name: 'project-overview', params: { projectId } }
        }
    } catch (error) {
        if (error instanceof ApiError && error.status === 401) return { name: 'login' }
        toast.error('Não foi possível abrir a edição deste projeto.')
        return { name: 'projects' }
    }
    return true
}
