# Backend — Gestor Tech

API REST em Node.js, Express, TypeScript e TypeORM. Os dados ficam em SQLite via `better-sqlite3`. O backend assina JWTs, armazena hashes de senha com bcryptjs e valida entradas com Zod.

Siga o [guia de execução](../ENTREGA.md) para instalar as dependências e inicializar o ambiente local. Execute os scripts a partir de `backend/`. `npm run dev` compila o TypeScript e inicia `dist/server.js`. Após um build, também é possível executar `npm start`. No PowerShell, use `npm.cmd`.

## Configuração

| Variável | Padrão ou regra | Uso |
| --- | --- | --- |
| `PORT` | `8080` | Porta da API. |
| `DATABASE_PATH` | `./data/gestor-tech.sqlite` | Arquivo SQLite, relativo a `backend/` ao executar a partir desse diretório. A demonstração usa um arquivo separado. |
| `DATABASE_SYNCHRONIZE` | `true` fora de produção | Use `true` para inicializar bancos locais novos ou atualizar bancos antigos sem `revoked_tokens`. |
| `JWT_SECRET` | Fallback local de desenvolvimento. Obrigatório em produção | Gere 32 bytes aleatórios conforme o guia, inclusive para demonstração local. Mantenha o valor fora do Git. |
| `JWT_EXPIRES_IN` | `8h` | Validade do JWT. |
| `CORS_ORIGINS` | `http://localhost:5173` | Lista de origens permitidas, separadas por vírgula. A origem deve coincidir com a URL usada no navegador. |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Opcionais em conjunto | Criam o administrador no `db:init` ou no início da API. Use e-mail exclusivo e senha de pelo menos 8 caracteres e até 72 bytes. |
| `NODE_ENV` | `development` | Controla os padrões de sincronização e logs. |

O [exemplo de ambiente](.env.example) lista as variáveis. A criação inicial mantém a senha de um administrador existente e recusa promover uma conta comum cujo e-mail coincida. O cadastro público sempre cria `USER`.

## Contrato REST

URLs abaixo são relativas à API, sem prefixo `/api`. Use JSON com `Content-Type: application/json` para enviar dados e `Authorization: Bearer <JWT>` nas rotas protegidas. Datas usam `YYYY-MM-DD`. Erros incluem `message`. Erros de validação incluem também `errors`.

| Método | Rota | Acesso ou resultado |
| --- | --- | --- |
| GET | `/health` | Público. Informa o estado do SQLite. |
| POST | `/auth/register` | Público. Recebe `nome`, `email` e `senha`. Retorna `{ token, user }`. |
| POST | `/auth/login` | Público. Recebe `email` e `senha`. Retorna `{ token, user }`. |
| GET | `/auth/me` | Conta da sessão atual. |
| POST | `/auth/logout` | Revoga o JWT recebido e retorna `204`. |
| GET | `/admin/users` | Somente admin. Lista `id`, `nome`, `email` e `role`. |
| GET | `/projects` | Listagem paginada. Admin vê todos. Conta comum vê apenas os próprios projetos e aqueles dos quais participa. |
| POST | `/projects` | Qualquer conta autenticada. O criador vira gerente. |
| GET | `/projects/:id` | Admin, gerente ou membro do projeto. |
| PUT | `/projects/:id` | Admin ou gerente. Atualiza `nome`, `descricao`, `dataInicio`, `dataFim` e `status`. |
| DELETE | `/projects/:id` | Admin ou gerente. Retorna `204` e remove atividades e vínculos relacionados. |
| GET | `/projects/:id/members` | Admin, gerente ou membro. |
| POST | `/projects/:id/members` | Admin ou gerente. Adiciona por `email` de conta cadastrada. |
| DELETE | `/projects/:id/members/:memberId` | Admin ou gerente. Usa o ID do vínculo exibido na resposta, não o ID da conta. |
| GET | `/projects/:id/activities` | Admin, gerente ou membro. Lista todas as atividades desse projeto. |
| POST | `/projects/:id/activities` | Admin ou gerente. Envia `titulo`, `descricao`, `prioridade`, `status`, `prazo` e `responsavelId` opcional ou nulo. |
| PUT | `/projects/:id/activities/:activityId` | Admin ou gerente. Usa o mesmo corpo da criação. |
| PATCH | `/projects/:id/activities/:activityId/status` | Admin, gerente ou responsável pela atividade. Envia `{ "status": "CONCLUIDA" }` ou outro status válido. |
| DELETE | `/projects/:id/activities/:activityId` | Admin ou gerente. |
| GET | `/activities/mine` | Conta autenticada. Retorna as atividades atribuídas à conta atual, com o projeto. |

Projetos aceitam `PLANEJADO`, `EM_ANDAMENTO` e `CONCLUIDO`. Atividades aceitam `A_FAZER`, `EM_ANDAMENTO` e `CONCLUIDA`. As prioridades são `BAIXA`, `MEDIA` e `ALTA`.

### Paginação de projetos

`GET /projects?page=1&limit=12&status=PLANEJADO&search=portal` devolve os projetos acessíveis que satisfazem os dois filtros. A lista é ordenada pela criação mais recente, com o ID como desempate.

| Parâmetro | Valores |
| --- | --- |
| `page` | Inteiro entre 1 e 1.000.000. Padrão: 1. |
| `limit` | Inteiro entre 1 e 100. Padrão: 12. |
| `status` | Um dos status de projeto. Opcional. |
| `search` | Trecho do nome do projeto, sem distinção entre maiúsculas e minúsculas. Até 120 caracteres após remover espaços nas extremidades. Opcional. |
| `role` | `GERENTE`, `MEMBRO` ou `ADMIN`. O último seleciona projetos acessíveis pela administração global sem vínculo contextual. Opcional. |

A resposta é `{ items, page, limit, total, totalPages }`. `total` considera o escopo de acesso e os filtros. Se não houver resultados, `items` fica vazio e `totalPages` é 0. Parâmetros inválidos retornam `422`. Cada projeto inclui `papelAtual` e `podeGerenciar`. Um administrador pode conservar um vínculo contextual e ainda ter permissão de gerência.

## Permissões e persistência

- A API valida o JWT e consulta o papel vigente da conta no banco. Depois do logout, o mesmo token recebe `401`, inclusive após reiniciar a API. Outras sessões da conta continuam válidas. Somente o resumo do token e sua expiração são registrados para revogação.
- Gerentes administram seus projetos. Membros leem os projetos vinculados e só alteram o status de atividades atribuídas a eles. Um membro sem permissão de escrita recebe `403`. Uma conta comum sem vínculo não pode ver o projeto por ID e recebe `404`.
- Uma atividade só pode ser atribuída ao gerente ou a um membro do mesmo projeto. Vínculos duplicados são rejeitados. Antes de remover um membro, reatribua suas atividades ou deixe-as sem responsável.

| Tabela | Relação |
| --- | --- |
| `users` | Contas com e-mail único, papel global e hash de senha. Uma conta pode gerenciar ou integrar vários projetos. |
| `projects` | Cada projeto tem um gerente. |
| `project_members` | Liga usuários e projetos. O par projeto/usuário é único. |
| `activities` | Cada atividade pertence a um projeto e pode ter um responsável. |
| `revoked_tokens` | Tabela técnica com os resumos de JWTs revogados e seus vencimentos. |

Excluir um projeto remove seus vínculos e atividades em cascata e preserva as contas. Os dados permanecem no mesmo arquivo após reiniciar o processo. `npm run db:info` inspeciona tabelas e contas sem mostrar hashes. Para iniciar com sincronização desativada, provisione previamente o esquema completo.

## Organização e verificações

- `src/config/` e `src/database/` definem ambiente e conexão.
- `src/routes/`, `src/controllers/`, `src/middlewares/` e `src/services/` organizam HTTP, validação, autenticação e regras de negócio.
- `src/entities/` mapeia as tabelas. `src/scripts/` inicializa e inspeciona o banco.
- `tests/integration.test.cjs` executa requisições HTTP reais sobre bancos temporários.

```bash
npm run type-check
npm test
npm run build
```
