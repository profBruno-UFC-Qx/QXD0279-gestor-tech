export type ProjectStatus = 'PLANEJADO' | 'EM_ANDAMENTO' | 'CONCLUIDO'
export type ProjectRole = 'GERENTE' | 'MEMBRO' | 'ADMIN'

export interface Project {
    id: number
    nome: string
    descricao: string
    dataInicio: string
    dataFim: string
    status: ProjectStatus
    gerenteId: number
    gerente?: {
        id: number
        nome: string
    }
    papelAtual: ProjectRole
    podeGerenciar: boolean
}

export interface ProjectPage {
    items: Project[]
    page: number
    limit: number
    total: number
    totalPages: number
}

export interface ProjectPayload {
    nome: string
    descricao: string
    dataInicio: string
    dataFim: string
    status: ProjectStatus
}
