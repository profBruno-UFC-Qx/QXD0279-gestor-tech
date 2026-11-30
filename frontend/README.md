# Frontend — Gestor Tech

SPA em Vue 3 com Composition API e `<script setup lang="ts">`, TypeScript, Vite, Vue Router e Pinia. Reka UI fornece primitivas de diálogo e menu, Unovis renderiza os gráficos, Lucide fornece os ícones e Vue Sonner exibe feedback. As fontes são servidas por Fontsource.

## Execução local

Siga o [guia de execução](../ENTREGA.md) para instalar os pacotes e iniciar a API e o frontend. O frontend usa `http://localhost:5173` no roteiro. Execute os scripts a partir de `frontend/`.

| Variável | Padrão | Uso |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8080` | URL base da API. |
| `VITE_API_TIMEOUT_MS` | `15000` | Timeout das requisições em milissegundos. |

Consulte o [exemplo de ambiente](.env.example). Se usar outro host ou porta no frontend, ajuste também o `CORS_ORIGINS` do backend. No build de produção, informe as variáveis Vite antes de compilar.

## Rotas

| Rota | Acesso e finalidade |
| --- | --- |
| `/` | Público. Apresentação da plataforma. |
| `/login`, `/cadastro` | Públicas. Autenticação e criação de conta. |
| `/dashboard` | Autenticado. Seleção do projeto, métricas, gráficos, prazos e equipe. |
| `/projetos`, `/projetos/novo` | Autenticado. Listagem paginada, filtros e criação. |
| `/projetos/:projectId` | Projeto acessível. Visão geral, indicadores e exclusão por admin ou gerente. |
| `/projetos/:projectId/editar` | Admin ou gerente do projeto. |
| `/projetos/:projectId/equipe` | Projeto acessível. Admin ou gerente pode incluir e remover vínculos. |
| `/projetos/:projectId/atividades` | Projeto acessível. CRUD por admin ou gerente. O responsável pode atualizar o status da sua atividade. |
| `/minhas-atividades` | Kanban com atividades atribuídas à conta e atividades dos projetos que ela pode gerenciar. |
| `/administracao/usuarios` | Somente admin. Consulta de contas cadastradas. |

Endereços desconhecidos exibem a página 404. Um visitante que tenta acessar uma rota protegida é direcionado ao login. O login leva a `/dashboard` e o logout volta a `/`.

## Dados, sessão e permissões

- `src/services/api.ts` centraliza JSON, cabeçalho Bearer, timeout e tratamento de erros. Projetos, equipe e atividades usam a API real. Somente dados de sessão são mantidos no `localStorage`.
- A store Pinia restaura a sessão por `GET /auth/me`. O logout chama `POST /auth/logout` e limpa a sessão no navegador. Se a API estiver indisponível, o navegador encerra a sessão local e informa que não recebeu confirmação do servidor.
- A página de projetos usa a paginação, os filtros e a busca por nome da API. Dashboard e Kanban percorrem as páginas de projetos necessárias. O dashboard usa todas as atividades do projeto selecionado, inclusive para o percentual de conclusão.
- A interface usa a permissão devolvida pela API para ocultar ações de gerência e impedir que um membro abra a edição por URL direta. O backend valida novamente cada operação.

Consulte os [endpoints e as regras do backend](../backend/README.md#contrato-rest).

## Organização

| Diretório | Conteúdo |
| --- | --- |
| `src/router/`, `src/layouts/`, `src/views/` | Rotas, guards, layouts e telas públicas e restritas |
| `src/stores/`, `src/services/`, `src/types/` | Sessão, integração REST, testes de serviço e contratos TypeScript |
| `src/components/` | Componentes de navegação, dashboard, projetos e UI reutilizável |
| `src/assets/styles/` | Tokens de cor, espaçamento, tipografia e estilos comuns |

A interface usa tema claro, navegação inferior em telas pequenas, regiões roláveis nas tabelas e primitivas de foco do Reka UI para diálogos e painéis.

## Verificações

```bash
npm run type-check
npm test
npm run build
```

No PowerShell, use `npm.cmd`. O Vitest cobre métricas do dashboard e a composição de dados do Kanban. O build de produção executa o typecheck e gera o bundle em `dist/`.
