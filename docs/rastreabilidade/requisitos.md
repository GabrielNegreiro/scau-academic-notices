# Rastreabilidade inicial dos requisitos

Esta matriz distingue a infraestrutura da Etapa 1, RF01 na Etapa 2 e RF02/RF03 na Etapa 3. Os demais requisitos funcionais permanecem planejados.

| Requisito | Módulo planejado | Infraestrutura configurada | Modelo de dados preparado | Funcionalidade implementada | Estado |
|---|---|---|---|---|---|
| RF01 — Autenticação | `auth` e middlewares `authenticate`/`authorize` | `JWT_SECRET`, `JWT_EXPIRES_IN`, Zod, bcrypt e jose configurados | `Usuario`, `PerfilUsuario`, e-mail único, `senhaHash` e setor | login JWT, `/me`, consulta do usuário atual, autorização ALUNO/SETOR e testes | Implementado |
| RF02 — Listagem de avisos | `avisos` | JWT, Zod, Prisma e paginação conectados | `Aviso` com índices por status, data, setor e categoria | `GET /api/avisos`, somente publicados, ordenação e paginação, testes e consulta real ao PostgreSQL | Implementado |
| RF03 — Detalhes do aviso | `avisos` | JWT, validação UUID e erros padronizados | relações com setor, categoria e autor | `GET /api/avisos/:id`, conteúdo publicado e autor público, testes e consulta real ao PostgreSQL | Implementado |
| RF04 — Download de anexos | `anexos` | tratamento de erros e autenticação futura reaproveitáveis | entidade `Anexo` deliberadamente adiada | nenhum upload ou download | Planejado |
| RF05 — Publicação de avisos | `avisos` | validação, persistência e erros preparados | `Aviso`, status, setor, categoria, autor e publicação | seed insere exemplo; não existe fluxo de publicação | Planejado |
| RF06 — Edição de avisos | `avisos` | services poderão aplicar autorização por setor | `atualizadoEm` e relações existentes | nenhuma rota de edição | Planejado |
| RF07 — Exclusão de avisos | `avisos` | erros e repositories preparados | FKs preservam integridade referencial | nenhuma rota de exclusão | Planejado |
| RF08 — Busca de avisos | `avisos` | PostgreSQL e repository suportam consulta especializada | título e conteúdo persistidos; índice textual ainda não definido | nenhuma busca | Planejado |
| RF09 — Filtros de avisos | `avisos` | query validation futura com Zod | índices por status, data, setor e categoria | nenhum filtro HTTP | Planejado |
| RF11 — Notificações | `notificacoes` | arquitetura aceita módulo e serviço futuros | entidade `Notificacao` deliberadamente adiada | nenhuma notificação | Planejado |

## Artefatos da Etapa 1

| Elemento técnico | Evidência |
|---|---|
| Inicialização HTTP | `backend/src/app.ts` e `backend/src/server.ts` |
| Segurança e ambiente | `backend/src/config`, Helmet, CORS e `.env.example` |
| Erros padronizados | `backend/src/middlewares` e `AppError` |
| Persistência | `backend/prisma/schema.prisma`, migration inicial e adapter PostgreSQL |
| Dados demonstrativos | `backend/prisma/seed.ts` idempotente |
| Verificação operacional | módulo `health` e endpoints `/api/health` e `/api/health/db` |
| Testes | `backend/tests` com health, 404 e erro 500 controlado |
| Arquitetura | `docs/arquitetura/arquitetura-inicial.md` |

## Artefatos da Etapa 2 — RF01

| Parte do requisito | Evidência |
|---|---|
| Login e consulta do usuário atual | `POST /api/auth/login`, `GET /api/auth/me`, `backend/src/modules/auth/auth.routes.ts` |
| Interpretação HTTP e validação | `AuthController` e `auth.schema.ts` |
| Regra de credenciais e emissão | `AuthService`, `JwtTokenService` e bcrypt |
| Consulta ao PostgreSQL | `AuthRepository` e `PrismaAuthRepository` |
| Verificação por requisição | `backend/src/middlewares/authenticate.ts` |
| Controle de papéis | `backend/src/middlewares/authorize.ts` |
| Testes RF01 | `backend/tests/auth.test.ts` com login, token, identidade e permissão |
| Contrato para React | `docs/api/autenticacao.md` |

## Artefatos da Etapa 3 — RF02 e RF03

| Requisito | Endpoint e camadas | Modelo e regra | Testes e documentação |
|---|---|---|---|
| RF02 | `GET /api/avisos`; `AvisosController.list` → `AvisosService.list` → `PrismaAvisosRepository.list` | `Aviso` com `status = PUBLICADO`; `count`, `skip`, `take`, data descendente, ID crescente, data nula ao final | `backend/tests/avisos.test.ts` (listagem, papéis, visibilidade, paginação, ordenação, erro e lista vazia); `docs/api/avisos-consulta.md` |
| RF03 | `GET /api/avisos/:id`; `AvisosController.detail` → `AvisosService.findPublishedById` → `PrismaAvisosRepository.findById` | `Aviso` com relações `Setor`, `Categoria` e `Usuario`; UUID validado por Zod; somente `PUBLICADO` | `backend/tests/avisos.test.ts` (detalhe, 400, 401, 404, visibilidade e dados públicos); `docs/api/avisos-consulta.md` |

## Encadeamento futuro

RF01 fornece identidade e autorização por perfil. RF02 e RF03 usam o repository de consulta de avisos publicados. RF05, RF06 e RF07 poderão reutilizar a identidade autenticada e os conceitos do modelo, acrescentando services que verificam vínculo com setor e autoria de cada aviso. RF04, RF08, RF09 e RF11 permanecem planejados.
