const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const { after, before, test } = require('node:test')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const jwt = require('jsonwebtoken')
const { DataSource } = require('typeorm')

const testDirectory = mkdtempSync(join(tmpdir(), 'gestor-tech-test-'))
process.env.NODE_ENV = 'test'
process.env.DATABASE_PATH = join(testDirectory, 'integration.sqlite')
process.env.DATABASE_SYNCHRONIZE = 'true'
process.env.JWT_SECRET = 'integration-test-secret-with-at-least-32-characters'
process.env.ADMIN_NAME = 'Administrador de integração'
process.env.ADMIN_EMAIL = 'admin@example.test'
process.env.ADMIN_PASSWORD = 'Senha-de-integracao-123!'

const { app } = require('../dist/app.js')
const { AppDataSource, initializeDatabase } = require('../dist/database/data-source.js')
const { seedAdminFromEnvironment } = require('../dist/services/auth.service.js')
const { Project } = require('../dist/entities/Project.js')
const { User } = require('../dist/entities/User.js')
const { RevokedToken } = require('../dist/entities/RevokedToken.js')

let server
let baseUrl

before(async () => {
    await initializeDatabase()
    assert.equal(await seedAdminFromEnvironment(), true)
    await new Promise((resolve) => {
        server = app.listen(0, '127.0.0.1', () => {
            const address = server.address()
            baseUrl = `http://127.0.0.1:${address.port}`
            resolve()
        })
    })
})

after(async () => {
    if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    if (AppDataSource.isInitialized) await AppDataSource.destroy()
    rmSync(testDirectory, { recursive: true, force: true })
})

async function api(path, { method = 'GET', token, body } = {}) {
    const headers = { Accept: 'application/json' }
    if (token) headers.Authorization = `Bearer ${token}`
    if (body !== undefined) headers['Content-Type'] = 'application/json'

    const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await response.text()
    return {
        status: response.status,
        body: text ? JSON.parse(text) : undefined,
    }
}

async function register(nome, email) {
    const response = await api('/auth/register', {
        method: 'POST',
        body: { nome, email, senha: 'Senha123!' },
    })
    assert.equal(response.status, 201)
    return response.body
}

const projectPayload = {
    nome: 'MVP Gestor Tech',
    descricao: 'Fluxo principal persistido',
    dataInicio: '2026-11-01',
    dataFim: '2026-12-20',
    status: 'EM_ANDAMENTO',
}

test('fluxo principal, persistência, autenticação e regras de acesso', async () => {
    const unauthenticated = await api('/projects')
    assert.equal(unauthenticated.status, 401)

    const invalidLogin = await api('/auth/login', {
        method: 'POST',
        body: { email: 'ninguem@example.com', senha: 'senha-incorreta' },
    })
    assert.equal(invalidLogin.status, 401)

    const manager = await register('Gerente', 'gerente@example.com')
    const member = await register('Membro', 'membro@example.com')
    const outsider = await register('Usuário sem vínculo', 'terceiro@example.test')

    const currentUser = await api('/auth/me', { token: manager.token })
    assert.equal(currentUser.status, 200)
    assert.equal(currentUser.body.email, 'gerente@example.com')

    const adminLogin = await api('/auth/login', {
        method: 'POST',
        body: { email: process.env.ADMIN_EMAIL, senha: process.env.ADMIN_PASSWORD },
    })
    assert.equal(adminLogin.status, 200)
    assert.equal(adminLogin.body.user.role, 'ADMIN')

    const createProject = await api('/projects', {
        method: 'POST',
        token: manager.token,
        body: projectPayload,
    })
    assert.equal(createProject.status, 201)
    assert.equal(createProject.body.gerenteId, manager.user.id)
    assert.equal(createProject.body.papelAtual, 'GERENTE')
    const project = createProject.body

    const invalidDates = await api('/projects', {
        method: 'POST',
        token: manager.token,
        body: { ...projectPayload, nome: 'Datas inválidas', dataInicio: '2026-12-01', dataFim: '2026-11-01' },
    })
    assert.equal(invalidDates.status, 422)

    const memberProjectResponse = await api('/projects', {
        method: 'POST',
        token: member.token,
        body: { ...projectPayload, nome: 'Projeto do membro' },
    })
    assert.equal(memberProjectResponse.status, 201)
    const memberProject = memberProjectResponse.body

    const managerAsMember = await api(`/projects/${memberProject.id}/members`, {
        method: 'POST',
        token: member.token,
        body: { email: manager.user.email },
    })
    assert.equal(managerAsMember.status, 201)

    const managerProjects = await api('/projects', { token: manager.token })
    assert.equal(managerProjects.status, 200)
    assert.equal(managerProjects.body.items.find((item) => item.id === project.id).papelAtual, 'GERENTE')
    assert.equal(managerProjects.body.items.find((item) => item.id === memberProject.id).papelAtual, 'MEMBRO')

    const addMember = await api(`/projects/${project.id}/members`, {
        method: 'POST',
        token: manager.token,
        body: { email: member.user.email },
    })
    assert.equal(addMember.status, 201)
    const projectMember = addMember.body

    const duplicateMember = await api(`/projects/${project.id}/members`, {
        method: 'POST',
        token: manager.token,
        body: { email: member.user.email },
    })
    assert.equal(duplicateMember.status, 409)

    const adminProject = await api(`/projects/${project.id}`, { token: adminLogin.body.token })
    assert.equal(adminProject.status, 200)
    assert.equal(adminProject.body.papelAtual, 'ADMIN')
    assert.equal(adminProject.body.podeGerenciar, true)
    assert.equal((await api(`/projects/${project.id}`, { token: outsider.token })).status, 404)

    const memberCanRead = await api(`/projects/${project.id}`, { token: member.token })
    assert.equal(memberCanRead.status, 200)
    assert.equal(memberCanRead.body.papelAtual, 'MEMBRO')

    const memberCannotEditProject = await api(`/projects/${project.id}`, {
        method: 'PUT',
        token: member.token,
        body: { ...projectPayload, nome: 'Alteração indevida' },
    })
    assert.equal(memberCannotEditProject.status, 403)

    const memberCannotManageTeam = await api(`/projects/${project.id}/members`, {
        method: 'POST',
        token: member.token,
        body: { email: outsider.user.email },
    })
    assert.equal(memberCannotManageTeam.status, 403)

    const activityPayload = {
        titulo: 'Concluir fluxo principal',
        descricao: 'Atividade atribuída à segunda conta',
        prioridade: 'ALTA',
        status: 'A_FAZER',
        prazo: '2026-11-30',
        responsavelId: member.user.id,
    }

    const outsiderAsAssignee = await api(`/projects/${project.id}/activities`, {
        method: 'POST',
        token: manager.token,
        body: { ...activityPayload, titulo: 'Responsável inválido', responsavelId: outsider.user.id },
    })
    assert.equal(outsiderAsAssignee.status, 422)

    const { responsavelId: _responsavelId, ...activityWithoutAssignee } = activityPayload
    const createUnassigned = await api(`/projects/${project.id}/activities`, {
        method: 'POST',
        token: manager.token,
        body: { ...activityWithoutAssignee, titulo: 'Atividade sem responsável' },
    })
    assert.equal(createUnassigned.status, 201)
    assert.equal(createUnassigned.body.responsavelId, null)
    const deleteUnassigned = await api(`/projects/${project.id}/activities/${createUnassigned.body.id}`, {
        method: 'DELETE',
        token: manager.token,
    })
    assert.equal(deleteUnassigned.status, 204)

    const createActivity = await api(`/projects/${project.id}/activities`, {
        method: 'POST',
        token: manager.token,
        body: activityPayload,
    })
    assert.equal(createActivity.status, 201)
    assert.equal(createActivity.body.responsavelId, member.user.id)
    const assignedActivity = createActivity.body

    const createManagerActivity = await api(`/projects/${project.id}/activities`, {
        method: 'POST',
        token: manager.token,
        body: { ...activityPayload, titulo: 'Atividade do gerente', responsavelId: manager.user.id },
    })
    assert.equal(createManagerActivity.status, 201)
    const managerActivity = createManagerActivity.body

    const memberCannotCreate = await api(`/projects/${project.id}/activities`, {
        method: 'POST',
        token: member.token,
        body: { ...activityPayload, titulo: 'Criação indevida' },
    })
    assert.equal(memberCannotCreate.status, 403)

    const memberCannotEdit = await api(`/projects/${project.id}/activities/${assignedActivity.id}`, {
        method: 'PUT',
        token: member.token,
        body: { ...activityPayload, titulo: 'Edição indevida' },
    })
    assert.equal(memberCannotEdit.status, 403)

    const memberCannotDelete = await api(`/projects/${project.id}/activities/${assignedActivity.id}`, {
        method: 'DELETE',
        token: member.token,
    })
    assert.equal(memberCannotDelete.status, 403)

    const memberCannotUpdateOther = await api(`/projects/${project.id}/activities/${managerActivity.id}/status`, {
        method: 'PATCH',
        token: member.token,
        body: { status: 'CONCLUIDA' },
    })
    assert.equal(memberCannotUpdateOther.status, 403)

    const mine = await api('/activities/mine', { token: member.token })
    assert.equal(mine.status, 200)
    assert.equal(mine.body.length, 1)
    assert.equal(mine.body[0].projeto.nome, project.nome)

    const completeActivity = await api(`/projects/${project.id}/activities/${assignedActivity.id}/status`, {
        method: 'PATCH',
        token: member.token,
        body: { status: 'CONCLUIDA' },
    })
    assert.equal(completeActivity.status, 200)
    assert.equal(completeActivity.body.status, 'CONCLUIDA')

    const managerDashboardData = await api(`/projects/${project.id}/activities`, { token: manager.token })
    assert.equal(managerDashboardData.status, 200)
    assert.equal(managerDashboardData.body.length, 2)
    assert.equal(
        managerDashboardData.body.find((item) => item.id === assignedActivity.id).status,
        'CONCLUIDA',
    )

    await AppDataSource.destroy()
    await initializeDatabase()
    const afterReload = await api(`/projects/${project.id}/activities`, { token: manager.token })
    assert.equal(afterReload.status, 200)
    assert.equal(afterReload.body.length, 2)
    assert.equal(afterReload.body.find((item) => item.id === assignedActivity.id).status, 'CONCLUIDA')

    const removalWithAssignments = await api(`/projects/${project.id}/members/${projectMember.id}`, {
        method: 'DELETE',
        token: manager.token,
    })
    assert.equal(removalWithAssignments.status, 409)
    assert.match(removalWithAssignments.body.message, /reatribua ou deixe sem responsável/i)

    const unassign = await api(`/projects/${project.id}/activities/${assignedActivity.id}`, {
        method: 'PUT',
        token: manager.token,
        body: { ...activityPayload, status: 'CONCLUIDA', responsavelId: null },
    })
    assert.equal(unassign.status, 200)

    const removeMember = await api(`/projects/${project.id}/members/${projectMember.id}`, {
        method: 'DELETE',
        token: manager.token,
    })
    assert.equal(removeMember.status, 204)

    const isolatedProject = await api('/projects', {
        method: 'POST',
        token: manager.token,
        body: { ...projectPayload, nome: 'Projeto para validar rota' },
    })
    assert.equal(isolatedProject.status, 201)
    const mismatchedProject = await api(`/projects/${isolatedProject.body.id}/activities/${managerActivity.id}`, {
        method: 'PUT',
        token: manager.token,
        body: { ...activityPayload, responsavelId: null },
    })
    assert.equal(mismatchedProject.status, 404)

    const managerDeletes = await api(`/projects/${project.id}/activities/${managerActivity.id}`, {
        method: 'DELETE',
        token: manager.token,
    })
    assert.equal(managerDeletes.status, 204)
})

test('paginação, filtros combinados e isolamento são aplicados na consulta', async () => {
    const manager = await register('Gerente de paginação', 'paginacao@example.test')
    const outsider = await register('Outro gerente', 'outro@example.test')
    const fixtures = [
        { nome: 'Gestão Norte', status: 'PLANEJADO' },
        { nome: 'Gestão Sul', status: 'PLANEJADO' },
        { nome: 'Gestão Antiga', status: 'CONCLUIDO' },
        { nome: 'Outro projeto', status: 'PLANEJADO' },
    ]
    const ids = []
    for (const fixture of fixtures) {
        const created = await api('/projects', { method: 'POST', token: manager.token, body: { ...projectPayload, ...fixture } })
        assert.equal(created.status, 201)
        ids.push(created.body.id)
    }
    assert.equal((await api('/projects', {
        method: 'POST', token: outsider.token, body: { ...projectPayload, nome: 'Gestão privada', status: 'PLANEJADO' },
    })).status, 201)

    const first = await api('/projects?page=1&limit=1&status=PLANEJADO&search=GESTÃO', { token: manager.token })
    const second = await api('/projects?page=2&limit=1&status=PLANEJADO&search=gestão', { token: manager.token })
    assert.equal(first.status, 200)
    assert.equal(second.status, 200)
    assert.deepEqual(first.body.items.map(({ id }) => id), [ids[1]])
    assert.deepEqual(second.body.items.map(({ id }) => id), [ids[0]])
    assert.deepEqual(
        { page: first.body.page, limit: first.body.limit, total: first.body.total, totalPages: first.body.totalPages },
        { page: 1, limit: 1, total: 2, totalPages: 2 },
    )
    const planned = await api('/projects?status=PLANEJADO', { token: manager.token })
    assert.equal(planned.body.total, 3)
    assert.ok(planned.body.items.every(({ status }) => status === 'PLANEJADO'))
    const found = await api('/projects?search=gestão', { token: manager.token })
    assert.equal(found.body.total, 3)
    const missing = await api('/projects?search=%25', { token: manager.token })
    assert.deepEqual(missing.body, { items: [], page: 1, limit: 12, total: 0, totalPages: 0 })
    const beyond = await api('/projects?page=99', { token: manager.token })
    assert.deepEqual(beyond.body, { items: [], page: 99, limit: 12, total: 4, totalPages: 1 })

    for (const query of ['page=0', 'page=1.5', 'page=1000001', 'limit=101', 'limit=x', 'page=1&page=2', 'status=INVALIDO', `search=${'a'.repeat(121)}`]) {
        assert.equal((await api(`/projects?${query}`, { token: manager.token })).status, 422, query)
    }
})

test('administrador gerencia projetos, equipes e atividades; exclusão mantém integridade', async () => {
    const manager = await register('Dono do projeto', 'dono@example.test')
    const member = await register('Membro do projeto', 'membro-crud@example.test')
    const outsider = await register('Terceiro', 'isolado@example.test')
    const { body: admin } = await api('/auth/login', {
        method: 'POST', body: { email: process.env.ADMIN_EMAIL, senha: process.env.ADMIN_PASSWORD },
    })
    assert.equal((await api('/admin/users', { token: manager.token })).status, 403)
    const users = await api('/admin/users', { token: admin.token })
    assert.equal(users.status, 200)
    assert.ok(users.body.some(({ id }) => id === manager.user.id))
    assert.ok(users.body.every((user) => Object.keys(user).sort().join(',') === 'email,id,nome,role'))
    const registerWithRole = await api('/auth/register', {
        method: 'POST', body: { nome: 'Outra conta', email: 'proibido@example.test', senha: 'Senha123!', role: 'ADMIN' },
    })
    assert.equal(registerWithRole.status, 422)

    const created = await api('/projects', { method: 'POST', token: manager.token, body: projectPayload })
    assert.equal(created.status, 201)
    const { id } = created.body
    const url = `/projects/${id}`
    assert.ok((await api('/projects?limit=100', { token: admin.token })).body.items.some((project) => project.id === id))
    const updated = await api(url, {
        method: 'PUT', token: admin.token, body: { ...projectPayload, nome: 'Atualizado pelo administrador' },
    })
    assert.equal(updated.status, 200)
    assert.equal(updated.body.gerenteId, manager.user.id)
    assert.equal((await api(url, { token: manager.token })).body.nome, 'Atualizado pelo administrador')
    const added = await api(`${url}/members`, { method: 'POST', token: admin.token, body: { email: member.user.email } })
    assert.equal(added.status, 201)
    assert.equal((await api(`${url}/members`, { token: admin.token })).body.length, 1)
    const extraMember = await api(`${url}/members`, { method: 'POST', token: admin.token, body: { email: outsider.user.email } })
    assert.equal(extraMember.status, 201)
    assert.equal((await api(`${url}/members/${extraMember.body.id}`, { method: 'DELETE', token: admin.token })).status, 204)

    const activity = {
        titulo: 'Dependente', descricao: '', prioridade: 'MEDIA', status: 'A_FAZER',
        prazo: '2026-12-02', responsavelId: member.user.id,
    }
    const createActivity = () => api(`${url}/activities`, { method: 'POST', token: admin.token, body: activity })
    const first = await createActivity()
    assert.equal(first.status, 201)
    const edit = await api(`${url}/activities/${first.body.id}`, {
        method: 'PUT', token: admin.token, body: { ...activity, titulo: 'Editada' },
    })
    assert.equal(edit.status, 200)
    assert.equal(edit.body.titulo, 'Editada')
    assert.equal((await api(`${url}/activities/${first.body.id}/status`, {
        method: 'PATCH', token: admin.token, body: { status: 'CONCLUIDA' },
    })).status, 200)
    assert.equal((await api(`${url}/activities/${first.body.id}`, { method: 'DELETE', token: admin.token })).status, 204)
    assert.equal((await createActivity()).status, 201)
    assert.equal((await api(url, { method: 'DELETE' })).status, 401)
    assert.equal((await api(url, { method: 'DELETE', token: member.token })).status, 403)
    assert.equal((await api(url, { method: 'DELETE', token: outsider.token })).status, 404)
    assert.equal((await api(url, { method: 'DELETE', token: admin.token })).status, 204)
    assert.equal((await api(url, { method: 'DELETE', token: admin.token })).status, 404)
    assert.equal((await api(`${url}/activities`, { token: admin.token })).status, 404)
    assert.equal((await api('/activities/mine', { token: member.token })).body.length, 0)
    for (const table of ['project_members', 'activities']) {
        assert.deepEqual(await AppDataSource.query(`SELECT COUNT(*) AS count FROM ${table} WHERE projetoId = ?`, [id]), [{ count: 0 }])
    }
    assert.deepEqual(await AppDataSource.query('PRAGMA foreign_keys'), [{ foreign_keys: 1 }])
    assert.deepEqual(await AppDataSource.query('PRAGMA foreign_key_check'), [])
    assert.equal((await api('/auth/me', { token: member.token })).status, 200)

    const owned = await api('/projects', { method: 'POST', token: manager.token, body: projectPayload })
    assert.equal((await api(`/projects/${owned.body.id}`, { method: 'DELETE', token: manager.token })).status, 204)
})

test('JWT inválido ou expirado é recusado e logout revoga somente o token atual, mesmo após reinício', async () => {
    const session = await register('Sessão de teste', 'sessao@example.test')
    const login = await api('/auth/login', { method: 'POST', body: { email: session.user.email, senha: 'Senha123!' } })
    assert.equal(login.status, 200)
    assert.notEqual(login.body.token, session.token)

    const expired = jwt.sign({ role: 'USER' }, process.env.JWT_SECRET, { subject: String(session.user.id), expiresIn: -1 })
    for (const token of ['inválido', expired]) {
        assert.equal((await api('/auth/me', { token })).status, 401)
    }
    assert.equal((await api('/auth/logout', { method: 'POST', token: session.token })).status, 204)
    assert.equal((await api('/projects', { token: session.token })).status, 401)
    assert.equal((await api('/projects', { token: login.body.token })).status, 200)
    await AppDataSource.destroy()
    await initializeDatabase()
    assert.equal((await api('/projects', { token: session.token })).status, 401)
    assert.equal((await api('/auth/me', { token: login.body.token })).status, 200)
})

test('inicialização preserva o esquema anterior e não promove conta comum pelo provisionamento', async () => {
    const database = join(testDirectory, 'legacy.sqlite')
    const options = { ...AppDataSource.options, database }
    const entities = options.entities.filter((entity) => entity !== RevokedToken)
    const legacyDataSource = new DataSource({ ...options, entities })
    await legacyDataSource.initialize()

    const accountEmail = 'conta-anterior@example.test'
    try {
        const { id } = await legacyDataSource.getRepository(User).save({
            nome: 'Conta anterior', email: accountEmail, senhaHash: 'fixture-hash', role: 'USER',
        })
        await legacyDataSource.getRepository(Project).insert({ ...projectPayload, gerenteId: id })
    } finally {
        await legacyDataSource.destroy()
    }

    const initializer = spawnSync(process.execPath, [join(__dirname, '../dist/scripts/init-database.js')], {
        env: { ...process.env, DATABASE_PATH: database, ADMIN_EMAIL: accountEmail },
        encoding: 'utf8',
        timeout: 15000,
    })
    assert.equal(initializer.status, 1)
    assert.match(initializer.stderr, /ADMIN_EMAIL já pertence a uma conta comum/)

    const upgraded = new DataSource({ ...options, synchronize: false })
    await upgraded.initialize()
    try {
        const user = await upgraded.getRepository(User).findOneByOrFail({ email: accountEmail })
        assert.equal(user.role, 'USER')
        assert.equal(await upgraded.getRepository(Project).countBy({ gerenteId: user.id }), 1)
        assert.equal(await upgraded.getRepository(RevokedToken).count(), 0)
    } finally {
        await upgraded.destroy()
    }
})
