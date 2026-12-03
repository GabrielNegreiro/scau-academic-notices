# Rastreabilidade inicial dos requisitos

Esta matriz distingue a infraestrutura da Etapa 1, RF01 na Etapa 2, RF02/RF03 na Etapa 3, RF05/RF06/RF07 na Etapa 4 e RF08/RF09 na Etapa 5. RF04 e RF11 permanecem planejados.

| Requisito | Módulo planejado | Infraestrutura configurada | Modelo de dados preparado | Funcionalidade implementada | Estado |
|---|---|---|---|---|---|
| RF01 — Autenticação | `auth` e middlewares `authenticate`/`authorize` | `JWT_SECRET`, `JWT_EXPIRES_IN`, Zod, bcrypt e jose configurados | `Usuario`, `PerfilUsuario`, e-mail único, `senhaHash` e setor | login JWT, `/me`, consulta do usuário atual, autorização ALUNO/SETOR e testes | Implementado |
| RF02 — Listagem de avisos | `avisos` | JWT, Zod, Prisma e paginação conectados | `Aviso` com índices por status, data, setor e categoria | `GET /api/avisos`, somente publicados, ordenação e paginação, testes e consulta real ao PostgreSQL | Implementado |
| RF03 — Detalhes do aviso | `avisos` | JWT, validação UUID e erros padronizados | relações com setor, categoria e autor | `GET /api/avisos/:id`, conteúdo publicado e autor público, testes e consulta real ao PostgreSQL | Implementado |
| RF04 — Download de anexos | `anexos` | tratamento de erros e autenticação futura reaproveitáveis | entidade `Anexo` deliberadamente adiada | nenhum upload ou download | Planejado |
| RF05 — Publicação de avisos | `avisos` | JWT, SETOR, Zod, validação de categoria e erros padronizados | `Aviso`, status, setor, categoria, autor e publicação | `POST /api/avisos` cria `PUBLICADO` com autor, setor e data do servidor; 201 e Location; testes e PostgreSQL real | Implementado |
| RF06 — Edição de avisos | `avisos` | autorização por setor e corpo parcial estrito | `atualizadoEm` e relações existentes | `PATCH /api/avisos/:id` atualiza somente campos permitidos com condição de setor/status e preserva autor/data; testes e PostgreSQL real | Implementado |
| RF07 — Exclusão de avisos | `avisos` | autorização por setor e 404 uniforme | `ARQUIVADO` e FKs preservam histórico | `DELETE /api/avisos/:id` arquiva condicionalmente, retorna 204; registro persiste e sai de RF02/RF03; testes e PostgreSQL real | Implementado |
| RF08 — Busca de avisos | `avisos` | JWT, Zod, termo literal até 150 caracteres, Prisma `contains` insensível a caixa | título e conteúdo persistidos; índice textual ainda não definido | `GET /api/avisos?q=...`, busca parcial em título ou conteúdo, testes e PostgreSQL real | Implementado |
| RF09 — Filtros de avisos | `avisos` | Zod valida UUIDs, datas e paginação; datas locais de Fortaleza | `Aviso`, `Setor`, `Categoria`; índices por status/data, setor/status e categoria | `GET /api/avisos` com setor, categoria e período combináveis; `GET /api/setores` auxiliar; testes e PostgreSQL real | Implementado (setor, categoria e período) |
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

## Artefatos da Etapa 4 — RF05, RF06 e RF07

| Requisito | Rota, controller e service | Repository, modelo e regra | Testes e contrato |
|---|---|---|---|
| RF05 | `POST /api/avisos` → `AvisosManagementController.publish` → `AvisosManagementService.publish` | `PrismaAvisosManagementRepository.createPublished`; `Aviso` ligado ao `Setor`, `Usuario` autor e `Categoria` válidos; Zod valida título/conteúdo/categoria e rejeita campos extras | `backend/tests/avisos-management.test.ts`; fluxo real PostgreSQL; `docs/api/avisos-gerenciamento.md` |
| RF06 | `PATCH /api/avisos/:id` → `AvisosManagementController.edit` → `AvisosManagementService.edit` | `existsOwnedPublished` e `updatePublishedOwned`; `updateMany` condicionado a ID, setor e `PUBLICADO`; somente título, conteúdo e categoria; autor e data preservados | testes HTTP de autorização, validação, corrida e preservação; fluxo real PostgreSQL; contrato da API |
| RF07 | `DELETE /api/avisos/:id` → `AvisosManagementController.archive` → `AvisosManagementService.archive` | `archivePublishedOwned`; `updateMany` condicionado a ID, setor e `PUBLICADO`; status muda para `ARQUIVADO`, sem remoção física | testes HTTP de 204/404, ocultação e preservação; consulta direta PostgreSQL; contrato da API |

`GET /api/categorias` usa `listCategories` para o seletor; `GET /api/avisos/meu-setor` reutiliza `AvisosController`, `AvisosService` e `PrismaAvisosRepository` com filtro obrigatório do setor autenticado. Os cenários comportamentais estão em `docs/testes/avisos-gerenciamento-bdd.md`; os cinco atributos em `docs/qualidade/etapa4.md`.

## Artefatos da Etapa 5 — RF08 e RF09

| Requisito | Camadas e modelo | Validação e teste | Documentação |
|---|---|---|---|
| RF08 | `GET /api/avisos` → `AvisosController.list` → `AvisosService.listSearch` → `PrismaAvisosRepository.list`; `Aviso.titulo` ou `Aviso.conteudo` | `searchQuerySchema` valida/normaliza `q`; `escapeLike` protege `%`, `_` e `\`; `backend/tests/avisos-search.test.ts` e fluxo real PostgreSQL | `docs/api/avisos-busca-filtros.md` e BDD |
| RF09 | mesmas camadas e `Aviso.setorId`, `Aviso.categoriaId`, `Aviso.dataPublicacao`; relações `Setor` e `Categoria` | UUIDs, datas e intervalo validados; limites de Fortaleza em UTC; `where` único para contagem e página; testes e fluxo real | contrato de API, BDD e `docs/qualidade/etapa5.md` |

`GET /api/setores` usa `SetoresController` → `SetoresService` → `PrismaSetoresRepository`, com autenticação e seleção pública. RF08/RF09 pertencem ao agrupamento **Busca e Organização** da metodologia SFCAD. O modelo não possui atributo de tipo independente de categoria/status; esse critério específico fica como extensão futura de RF09.

## Relação com a modelagem e próximas etapas

O diagrama de classes conceitual corresponde no banco a `Usuario.perfil` para ALUNO/SETOR, `Setor` como entidade institucional independente e `Aviso` com referências separadas a setor e autor; não foi criada uma hierarquia de tabelas. Os componentes de gestão e busca seguem o monólito modular e as camadas descritas em `docs/arquitetura/arquitetura-inicial.md`, que contém diagramas de classes e sequência da implementação. Os diagramas conceituais anteriores não constam como arquivos versionados neste repositório. A sequência anterior de publicação previa geração de notificações depois de criar o aviso; essa etapa da sequência **não foi implementada**, pois RF11 permanece planejado. RF04 também permanece planejado. A confirmação visual U02, o formulário visual U03 e o feedback U01/U05 dependem do frontend.
