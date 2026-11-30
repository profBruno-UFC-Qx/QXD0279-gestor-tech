# :package: Entrega Final

## :computer: Como executar o projeto

Instale Git e Node.js com npm. A execução foi homologada com **Node.js 22.20.0 e npm 10.9.3**. Os dois pacotes aceitam Node.js 22 a partir de 22.18.0 ou 24.12.0 em diante. O backend cria o arquivo SQLite localmente pelo driver `better-sqlite3`. Não é preciso instalar um servidor de banco de dados.

```bash
git clone --branch entrega-final https://github.com/profBruno-UFC-Qx/QXD0279-gestor-tech.git
cd QXD0279-gestor-tech
```

Use a branch `entrega-final` quando ela estiver publicada. Se já estiver no checkout do PR de entrega, abra dois terminais na raiz e siga diretamente para a instalação. Os exemplos abaixo definem o ambiente no terminal. Para usar arquivos locais, copie [backend/.env.example](backend/.env.example) e [frontend/.env.example](frontend/.env.example) para `.env` nos respectivos diretórios e aplique os mesmos valores.

### Windows (PowerShell)

No primeiro terminal, instale e inicie a API com um banco exclusivo da demonstração.

```powershell
cd backend
npm.cmd install
$env:PORT = '8080'
$env:DATABASE_PATH = './data/gestor-tech-demo.sqlite'
$env:DATABASE_SYNCHRONIZE = 'true'
$env:JWT_SECRET = node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
$env:JWT_EXPIRES_IN = '8h'
$env:CORS_ORIGINS = 'http://localhost:5173'
$env:ADMIN_NAME = 'Administrador Demo'
$env:ADMIN_EMAIL = 'admin.demo@example.test'
$env:ADMIN_PASSWORD = 'Somente-Demo-2026!'
npm.cmd run db:init
npm.cmd run dev
```

No segundo terminal, instale e inicie o frontend.

```powershell
cd frontend
npm.cmd install
$env:VITE_API_URL = 'http://localhost:8080'
npm.cmd run dev -- --port 5173 --strictPort
```

### Linux e macOS (Bash ou Zsh)

No primeiro terminal, instale e inicie a API.

```bash
cd backend
npm install
export PORT=8080
export DATABASE_PATH='./data/gestor-tech-demo.sqlite'
export DATABASE_SYNCHRONIZE=true
export JWT_SECRET="$(node -e 'console.log(require("node:crypto").randomBytes(32).toString("hex"))')"
export JWT_EXPIRES_IN='8h'
export CORS_ORIGINS='http://localhost:5173'
export ADMIN_NAME='Administrador Demo'
export ADMIN_EMAIL='admin.demo@example.test'
export ADMIN_PASSWORD='Somente-Demo-2026!'
npm run db:init
npm run dev
```

No segundo terminal, instale e inicie o frontend.

```bash
cd frontend
npm install
export VITE_API_URL='http://localhost:8080'
npm run dev -- --port 5173 --strictPort
```

### Verificação e encerramento

- Abra a [aplicação](http://localhost:5173/) e a [verificação da API](http://localhost:8080/health). O endpoint de saúde deve indicar `database: "connected"`.
- Na primeira inicialização local de um banco novo ou de um banco antigo sem a tabela `revoked_tokens`, use `DATABASE_SYNCHRONIZE=true`. O `db:init` aplica o esquema e cria o administrador se o e-mail ainda estiver livre. Se já existir um administrador com esse e-mail, a senha original será mantida. Se o e-mail pertencer a uma conta comum, use outro endereço ou um novo arquivo de demonstração.
- Guarde a chave JWT fora do repositório se precisar preservar sessões entre terminais. Gerar outra chave invalida as sessões anteriores. Ao testar a persistência, reinicie a API no mesmo terminal para conservar a configuração.
- Execute as verificações abaixo dentro de `backend/` e depois de `frontend/`.

  ```bash
  npm run type-check
  npm test
  npm run build
  ```

  No PowerShell, use `npm.cmd run type-check`, `npm.cmd test` e `npm.cmd run build`. Os testes de backend utilizam bancos temporários.
- Para encerrar, pressione **Ctrl+C** nos dois terminais. O arquivo `backend/data/gestor-tech-demo.sqlite` permanece para a próxima execução.

## :key: Credenciais de acesso para teste

As contas abaixo são fictícias e destinam-se exclusivamente à demonstração local.

| Papel | E-mail | Como obter acesso |
| --- | --- | --- |
| Administrador | `admin.demo@example.test` | O `db:init` cria a conta em um banco novo com a senha `Somente-Demo-2026!` informada na configuração acima. |
| Gerente de projeto | `gerente.demo@example.test` | Cadastre a conta em **Criar conta**, escolha uma senha de demonstração de pelo menos 6 caracteres e crie um projeto. |
| Membro de projeto | `membro.demo@example.test` | Cadastre outra conta e escolha uma senha de demonstração. Na conta gerente, abra **Equipe** e adicione este e-mail ao projeto. |

Gerente e membro são papéis contextuais. Quem cria o projeto se torna gerente dele. Quem é incluído na equipe se torna membro daquele projeto. A mesma conta pode exercer papéis diferentes em projetos distintos. Use perfis ou contextos de navegador separados para manter as sessões do gerente, do membro e do administrador.

### Roteiro de demonstração

1. Abra `/` sem sessão, confira a apresentação do Gestor Tech e tente acessar `/dashboard`. O navegador deve levar ao login. Cadastre as duas contas comuns e verifique o acesso ao dashboard com uma delas.
2. Como gerente, vá a **Projetos**, crie um projeto de demonstração, abra a **Visão geral** e edite nome, prazo ou status. Abra **Equipe**, adicione o membro e confira o vínculo.
3. Na aba **Atividades**, crie uma atividade atribuída ao membro e outra descartável. Consulte a lista, edite a descartável e exclua-a pelo diálogo de confirmação.
4. Como membro, abra o projeto vinculado. Confira a ausência das ações de gerência e tente abrir diretamente `/projetos/<id>/editar`, onde `<id>` é o número da URL do projeto. Na aba **Atividades** ou no **Kanban**, conclua a atividade atribuída. Como gerente, volte ao dashboard, selecione o projeto e confira o progresso atualizado.
5. Em **Projetos**, combine a busca por nome e o filtro por status. Para testar **Anterior** e **Próxima**, deixe pelo menos 13 projetos visíveis ao usuário e limpe os filtros. A listagem exibe 12 resultados por página.
6. Entre como administrador. Abra **Usuários** para consultar as contas e **Projetos** para abrir o projeto criado pelo gerente. Verifique que as ações de edição, equipe e atividades estão disponíveis também nesse projeto.
7. Exclua um projeto descartável que ainda tenha um membro e uma atividade atribuída. Leia o aviso e confirme. Verifique que o projeto some da listagem e que a atividade some do Kanban do membro. A conta do membro deve continuar conseguindo entrar. Mantenha outro projeto para a etapa seguinte.
8. No menu de usuário, selecione **Encerrar sessão**, confirme o retorno a `/` e tente abrir `/dashboard` diretamente. Reinicie a API no mesmo terminal e confira que o projeto preservado e seus dados continuam disponíveis após fazer login.

## :robot: Uso de ferramentas de Inteligência Artificial

Durante o desenvolvimento e a preparação da entrega final, duas ferramentas de inteligência artificial apoiaram as atividades de engenharia de software.

- **ChatGPT** apoiou o planejamento, a interpretação dos requisitos acadêmicos, a elaboração de prompts, a definição dos critérios de homologação e a análise dos relatórios de auditoria e homologação.
- **OpenAI Codex** apoiou a auditoria do código-fonte, a implementação assistida, as correções, a execução de testes, a homologação técnica e a preparação da documentação.

## :construction: Maiores dificuldades encontradas

- **Autorização e isolamento.** O papel `ADMIN` existia, mas a autorização só considerava os vínculos dos projetos. A verificação passou a usar o papel global da conta e as relações do projeto no backend. Testes distinguem as ações permitidas ao administrador, gerente e membro e confirmam o bloqueio para terceiros.
- **Paginação e integração com as métricas.** As listagens retornavam todos os registros e os filtros rodavam no navegador. A consulta passou a filtrar e paginar no SQLite. O dashboard continua consultando todas as páginas de projetos e usa o conjunto de atividades do projeto selecionado para calcular seus indicadores.
- **Integridade na exclusão.** Excluir um projeto exige remover as atividades e os vínculos de equipe sem remover as contas. A exclusão usa as chaves estrangeiras do SQLite e foi verificada com `PRAGMA foreign_key_check`.
- **Logout e compatibilidade com bancos antigos.** Limpar a sessão local não invalidava o JWT. A API passou a registrar o resumo criptográfico do token e seu vencimento no SQLite. Testes confirmaram a rejeição após reinício e a preservação de dados ao criar a tabela em um esquema anterior.
- **Navegação e confirmação.** Membros viam um atalho para criar atividades e conseguiam abrir diretamente a tela de edição. A interface passou a usar a permissão devolvida pela API. Na homologação, o diálogo compartilhado fechava antes de confirmar a exclusão de atividade. A confirmação foi corrigida para aguardar o resultado da operação.

## :warning: Limitações conhecidas

- O provisionamento documentado é local e usa sincronização de esquema. Para executar com `DATABASE_SYNCHRONIZE=false`, o banco precisa ter sido provisionado previamente.
- A área administrativa oferece consulta de contas e gestão de projetos, equipes e atividades. Alteração de papéis e exclusão de contas não fazem parte do fluxo de administração entregue.
- Notificações, anexos, comentários e histórico de eventos permanecem fora do escopo implementado.

<!-- kit:fim-secoes-genericas -->

## :desktop_computer: Tecnologias e frameworks utilizados

**Frontend:**

Vue 3 com Composition API, TypeScript, Vue Router, Pinia, Vite, Reka UI, Unovis e Vitest.

**Backend:**

Node.js, Express, TypeScript, TypeORM, SQLite via `better-sqlite3`, JWT, bcryptjs, Zod e Node Test Runner.


## :shipit: Operações implementadas para cada entidade da aplicação


| Entidade | Criação | Leitura | Atualização | Remoção |
| --- | --- | --- | --- | --- |
| Projeto | Sim | Sim | Sim | Sim |
| Atividade | Sim | Sim, em listagens | Sim, incluindo status | Sim |
| Vínculo de equipe | Sim | Sim | — | Sim |
| Usuário | Cadastro e criação inicial do admin | Sessão atual e diretório administrativo | — | — |

Atividade e vínculo de equipe dependem de um projeto e são removidos com ele. `revoked_tokens` é a tabela técnica de revogação de sessões.

## :neckbeard: Rotas da API REST utilizadas

| Método HTTP | URL |
| --- | --- |
| GET | `/health` |
| POST | `/auth/register`, `/auth/login`, `/auth/logout` |
| GET | `/auth/me`, `/admin/users` |
| GET, POST | `/projects` |
| GET, PUT, DELETE | `/projects/:id` |
| GET, POST | `/projects/:id/members` |
| DELETE | `/projects/:id/members/:memberId` |
| GET, POST | `/projects/:id/activities` |
| PUT, DELETE | `/projects/:id/activities/:activityId` |
| PATCH | `/projects/:id/activities/:activityId/status` |
| GET | `/activities/mine` |

Consulte o [contrato da API](backend/README.md#contrato-rest) para os parâmetros, formatos de resposta e permissões.
