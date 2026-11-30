# Gestor Tech

Aplicação web para pequenas equipes de software planejarem projetos, distribuírem atividades e acompanharem o progresso. A página inicial é pública. O ambiente autenticado reúne projetos, equipe, atividades, dashboard, Kanban e administração.

A SPA em Vue 3, Composition API e TypeScript usa Vue Router e Pinia. A API REST em Node.js, Express e TypeScript organiza o código em rotas, controllers e serviços. O TypeORM persiste usuários, projetos, vínculos de equipe e atividades no SQLite. A API aplica autenticação JWT, autorização e revogação persistente das sessões.

## Comece por aqui

1. Siga o [guia de execução e avaliação](ENTREGA.md) para clonar, configurar, inicializar e testar o projeto em Windows, Linux ou macOS.
2. Use a seção **Credenciais de acesso para teste** do guia para avaliar administrador, gerente e membro.
3. Consulte o [contrato REST e a modelagem](backend/README.md) e o [guia do frontend](frontend/README.md) para detalhes de manutenção.

Os dois pacotes têm lockfiles próprios. O projeto foi homologado com Node.js 22.20.0 e npm 10.9.3. A aplicação usa `http://localhost:5173` e a API usa `http://localhost:8080` no roteiro local.

## Estrutura

| Caminho | Conteúdo |
| --- | --- |
| [`backend/`](backend/) | API, entidades, scripts SQLite e testes HTTP de integração |
| [`frontend/`](frontend/) | SPA, componentes, store de sessão, cliente REST e testes Vitest |
| [`.github/workflows/`](.github/workflows/) | Validações acadêmicas e verificações de qualidade |
| [`PROPOSTA.md`](PROPOSTA.md) | Proposta aprovada |
| [`ENTREGA.md`](ENTREGA.md) | Instruções de entrega, execução e demonstração |
| [`ESTADO_ATUAL.md`](ESTADO_ATUAL.md) | Registro histórico de 16/11/2026, anterior à adequação final |
