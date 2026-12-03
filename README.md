# SCAU — Sistema Centralizado de Avisos Universitários

O SCAU é uma plataforma web acadêmica para centralizar comunicados oficiais de setores universitários. O projeto busca reduzir a dispersão de avisos em canais diferentes e oferecer aos estudantes uma fonte organizada e confiável de informações.

Esta branch reúne a API das Etapas 1–5, o frontend da Etapa 6 e as extensões da **Etapa 6.1**: cadastro público de alunos e administração institucional de setores, responsáveis e contas.

## Objetivo

Oferecer uma aplicação modular que permita:

- estudantes consultarem e encontrarem avisos;
- setores autorizados publicarem e gerenciarem seus comunicados;
- anexos e notificações serem adicionados sem reorganizar toda a aplicação.

## Tecnologias

- Node.js (recomendado: 24 LTS; suporte declarado: `>=22 <26`) e npm;
- TypeScript 5.9 e Express 5;
- PostgreSQL 17 em Docker;
- Prisma ORM 7 com `@prisma/adapter-pg`;
- Zod, dotenv, CORS e Helmet;
- `jose` para assinatura e verificação de JWT HS256 e bcrypt para senhas;
- Vitest 4 e Supertest;
- React, Vite, React Router, Tailwind CSS, TanStack Query, React Hook Form, Zod, Lucide e Playwright no frontend.

As versões são fixadas no `package.json` e no `package-lock.json` para tornar a instalação reproduzível. O Prisma 7 gera o client em `src/generated/prisma`; esse diretório não é versionado e é recriado automaticamente antes de `dev`, `build` e `test`.

## Arquitetura

O back-end é um **monólito modular com arquitetura em camadas**. Cada módulo pode conter rota, controller, service e repository. Controllers tratam HTTP, services concentram regras da aplicação e repositories isolam persistência. Middlewares e recursos compartilhados ficam fora dos módulos de negócio.

```text
backend/
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── config/
│   ├── middlewares/
│   ├── modules/
│   │   ├── admin/
│   │   ├── auth/
│   │   ├── avisos/
│   │   └── health/
│   ├── shared/
│   ├── app.ts
│   ├── routes.ts
│   └── server.ts
├── tests/
├── .env.example
├── package.json
├── prisma.config.ts
├── tsconfig.json
└── vitest.config.ts
```

A justificativa do backend está em [arquitetura inicial](docs/arquitetura/arquitetura-inicial.md); a do React está em [arquitetura do frontend](docs/arquitetura/frontend.md). Os contratos HTTP estão em [autenticação](docs/api/autenticacao.md), [consulta](docs/api/avisos-consulta.md), [gerenciamento](docs/api/avisos-gerenciamento.md) e [busca e filtros](docs/api/avisos-busca-filtros.md); a matriz está em [rastreabilidade](docs/rastreabilidade/requisitos.md).

## Pré-requisitos

- Node.js 22 ou 24 (24 LTS recomendado);
- npm 10 ou superior;
- Docker Desktop com Docker Compose, para o banco local.

O ambiente de desenvolvimento usado para validar esta etapa possuía Node 25.2.1. O projeto foi compilado e testado nesse runtime, mas a versão LTS é a recomendação para desenvolvimento e CI.

## Configuração

Na raiz do repositório, crie o arquivo local de ambiente:

```powershell
Copy-Item backend/.env.example backend/.env
```

Edite `backend/.env` e defina `SEED_USER_PASSWORD` com uma senha local de pelo menos 12 caracteres antes de executar o seed. Gere também `JWT_SECRET` com 32 bytes aleatórios em hexadecimal:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Copie o resultado para `JWT_SECRET` em `backend/.env`. Não reutilize senhas reais. O `.env` é ignorado pelo Git.

Variáveis disponíveis:

| Variável | Uso |
|---|---|
| `DATABASE_URL` | conexão PostgreSQL usada pela API, Prisma e seed |
| `PORT` | porta HTTP da API |
| `NODE_ENV` | `development`, `test` ou `production` |
| `CORS_ORIGIN` | origens permitidas, separadas por vírgula; `*` libera todas |
| `JWT_SECRET` | obrigatória; chave aleatória de 64 caracteres hexadecimais (32 bytes) para HS256 |
| `JWT_EXPIRES_IN` | obrigatória; duração entre 60 segundos e 24 horas, por exemplo `1h` |
| `SEED_USER_PASSWORD` | senha local transformada em hash bcrypt pelo seed |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | dados locais exigidos somente por `npm run admin:bootstrap` para criar o primeiro ADMIN; nunca versionar valores reais |

Instale as dependências:

```powershell
Set-Location backend
npm install
```

Se o PowerShell bloquear `npm.ps1`, use `npm.cmd` nos mesmos comandos.

## PostgreSQL, migration e seed

O Compose publica o PostgreSQL em `localhost:5433` por padrão para evitar conflito com instalações locais na porta 5432.

```powershell
# Na raiz do repositório
docker compose up -d postgres
docker compose ps

# Dentro de backend/
npm run prisma:migrate:deploy
npm run prisma:seed
```

O volume `scau_postgres_data` preserva os dados. A porta pode ser alterada com `POSTGRES_PORT`; nesse caso, ajuste também a porta em `DATABASE_URL`.

Para criar uma migration durante uma alteração futura do schema:

```powershell
npm run prisma:migrate:dev -- --name nome_da_alteracao
```

O seed usa `upsert`, pode ser executado novamente sem duplicar registros e cria dados fictícios: dois setores, duas categorias, usuários dos perfis Aluno e Setor e um aviso publicado. As senhas são persistidas apenas como hashes bcrypt.

## Execução da API

Desenvolvimento com recarregamento automático:

```powershell
npm run dev
```

Build e execução compilada:

```powershell
npm run build
npm start
```

A API usa `http://localhost:3333` com a configuração de exemplo.

## Execução do frontend

Com PostgreSQL, migration e seed preparados e a API em execução em `http://localhost:3333`, abra outro terminal na raiz do projeto:

```powershell
Set-Location frontend
npm install
npm run dev -- --host localhost
```

Abra `http://localhost:5173`. O Vite encaminha `/api` para o backend. Mantenha `CORS_ORIGIN` do backend com `http://localhost:5173` (valor do exemplo). Para outra origem ou implantação, configure `CORS_ORIGIN` e `VITE_API_BASE_URL` conforme o ambiente; o exemplo de variável do frontend está em `frontend/.env.example`.

Use `aluno.demo@scau.local` ou `setor.demo@scau.local` com a senha local definida em `SEED_USER_PASSWORD` ao executar o seed. Estudantes também podem criar contas em `/cadastro`. SETOR publica, edita e arquiva avisos do próprio setor; ADMIN gerencia setores e contas em `/admin`, sem permissão de publicação. O JWT fica em `sessionStorage` durante a sessão da aba e é apagado no logout ou quando a API rejeita a sessão.

## Cadastro e administração — Etapa 6.1

Após configurar o PostgreSQL, aplique a nova migration aditiva e crie o administrador inicial sem editar o banco manualmente:

```powershell
Set-Location backend
npm run prisma:migrate:deploy
# Edite backend/.env local: ADMIN_NAME, ADMIN_EMAIL e ADMIN_PASSWORD forte.
npm run admin:bootstrap
```

`ADMIN_PASSWORD` deve ter 12–72 bytes UTF-8 e conter maiúscula, minúscula, número e símbolo. O bootstrap não promove contas existentes nem redefine a senha de um ADMIN já criado; pode ser repetido com segurança. Se as três variáveis estiverem ausentes ou inválidas, o comando falha com orientação, sem criar conta. Não use a mesma senha para contas de demonstração. Para acessar, inicie API e frontend como acima, abra `/login` e use as credenciais configuradas localmente; o perfil ADMIN segue para `/admin`.

| Método | Endpoint | Permissão e finalidade |
|---|---|---|
| POST | `/api/auth/register` | público; cria somente ALUNO |
| POST | `/api/auth/change-password` | autenticado; troca senha e invalida tokens anteriores |
| GET | `/api/admin/dashboard` | ADMIN; totais agregados |
| GET/POST | `/api/admin/setores` | ADMIN; lista paginada e cadastro |
| GET | `/api/admin/setores/options` | ADMIN; setores ativos para seleção |
| GET/PATCH | `/api/admin/setores/:id` | ADMIN; consulta e edição |
| PATCH | `/api/admin/setores/:id/status` | ADMIN; ativação/desativação |
| POST | `/api/admin/responsaveis` | ADMIN; cria SETOR com senha temporária |
| GET | `/api/admin/usuarios` e `/api/admin/usuarios/:id` | ADMIN; lista, filtra e consulta |
| PATCH | `/api/admin/usuarios/:id/status` | ADMIN; ativa/desativa ALUNO ou SETOR |
| POST | `/api/admin/responsaveis/:id/reset-password` | ADMIN; redefine senha temporária de SETOR |

Contas inativas e responsáveis de setores inativos não acessam endpoints protegidos. Senhas temporárias obrigam troca em `/alterar-senha`; depois é necessário novo login. Avisos históricos de setores inativos continuam consultáveis. Veja [cadastro](docs/api/cadastro.md), [administração](docs/api/administracao.md), [arquitetura](docs/arquitetura/administracao.md) e [testes](docs/testes/administracao.md).

Com a API em execução, `npm run test:integration` percorre os novos endpoints e verifica o PostgreSQL real. `npm run test:migration:fresh` aplica ambas as migrations em um banco temporário isolado e o remove após a validação.

Para verificar a interface:

```powershell
npm run lint
npm test
npm run build
npm run test:e2e -- --workers=1
```

O teste E2E usa Chrome instalado localmente, API, seed e PostgreSQL. Consulte [testes do frontend](docs/testes/frontend.md), [qualidade da Etapa 6](docs/qualidade/etapa6.md) e [capturas reais](docs/evidencias/frontend/).

### Endpoints atuais

| Método | Endpoint | Dependência do banco | Finalidade |
|---|---|---:|---|
| `GET` | `/api/health` | não | verifica o processo da API |
| `GET` | `/api/health/db` | sim | executa uma consulta real e retorna 503 se o banco falhar |
| `POST` | `/api/auth/login` | sim | valida credenciais e emite JWT |
| `GET` | `/api/auth/me` | sim | exige Bearer JWT e retorna usuário atual |
| `GET` | `/api/avisos` | sim | exige Bearer JWT; lista, busca e filtra somente avisos publicados |
| `GET` | `/api/avisos/:id` | sim | exige Bearer JWT e retorna detalhes de aviso publicado |
| `GET` | `/api/categorias` | sim | lista categorias para ALUNO, SETOR e ADMIN autenticados |
| `GET` | `/api/setores` | sim | lista setores para ALUNO, SETOR e ADMIN autenticados |
| `GET` | `/api/avisos/meu-setor` | sim | lista avisos publicados do setor autenticado, somente SETOR |
| `POST` | `/api/avisos` | sim | publica aviso, somente SETOR com vínculo |
| `PATCH` | `/api/avisos/:id` | sim | edita aviso publicado do próprio setor |
| `DELETE` | `/api/avisos/:id` | sim | arquiva aviso publicado do próprio setor |

Resposta do healthcheck principal:

```json
{
  "status": "ok",
  "service": "scau-api"
}
```

Rotas inexistentes e erros usam o formato consistente:

```json
{
  "error": {
    "code": "ROUTE_NOT_FOUND",
    "message": "Rota GET /api/exemplo não encontrada"
  }
}
```

Stacks e mensagens internas não são expostas em produção.

### Autenticação

O seed cria os usuários fictícios `aluno.demo@scau.local` e `setor.demo@scau.local` com a senha definida localmente em `SEED_USER_PASSWORD`. Para autenticar, envie `email` e `senha`:

```http
POST /api/auth/login HTTP/1.1
Content-Type: application/json

{"email":"aluno.demo@scau.local","senha":"<senha local do seed>"}
```

A resposta 200 contém `accessToken`, `tokenType: "Bearer"`, `expiresIn` em segundos e `usuario` com `id`, `nome`, `email`, `perfil` e `setorId`. Consulte a identidade atual com:

```http
GET /api/auth/me HTTP/1.1
Authorization: Bearer <accessToken>
```

O servidor verifica assinatura, algoritmo, expiração, perfil, estado ativo e versão de sessão no banco. Responsáveis de setores inativos são bloqueados. As rotas de escrita de avisos usam `authorize('SETOR')` e verificam o vínculo institucional e o setor na persistência; rotas administrativas exigem ADMIN. Em produção, o tráfego deve usar HTTPS. O frontend guarda o token em `sessionStorage` e restaura a identidade por `/me`.

### Consulta de avisos — RF02 e RF03

ALUNO, SETOR e ADMIN autenticados podem consultar avisos publicados. Inclua o token do login:

```http
GET /api/avisos?page=1&pageSize=20 HTTP/1.1
Authorization: Bearer <accessToken>
```

A listagem retorna `data` e `pagination` (`page`, `pageSize`, `total`, `totalPages`). Cada item traz título, resumo, data, setor e categoria. Os padrões são página 1 e 20 registros; `pageSize` aceita de 1 a 100. A ordem é data de publicação decrescente, datas nulas ao final e ID crescente como desempate. Somente `PUBLICADO` entra na resposta e na contagem.

```http
GET /api/avisos/77777777-7777-4777-8777-777777777777 HTTP/1.1
Authorization: Bearer <accessToken>
```

O detalhe retorna o conteúdo integral, as datas, setor, categoria e autor público. UUID inválido retorna 400; aviso inexistente, rascunho ou arquivado retorna o mesmo 404. Sem token válido, ambas as consultas retornam 401. Consulte [avisos-consulta.md](docs/api/avisos-consulta.md) para o contrato completo e exemplos JSON.

### Busca e filtros — RF08 e RF09

`GET /api/avisos` aceita `q` (até 150 caracteres), `setorId`, `categoriaId`, `dataInicio` e `dataFim`, combináveis com `page` e `pageSize`. A busca é parcial, sem distinção de maiúsculas e minúsculas, em título ou conteúdo. `%`, `_` e `\` são tratados literalmente; não há normalização de acentos. Datas `YYYY-MM-DD` usam o calendário de `America/Fortaleza`, com início inclusivo e fim exclusivo no dia seguinte. O total e a página consideram os mesmos filtros; sem resultados, a API retorna 200 e lista vazia.

```http
GET /api/avisos?q=monitoria&setorId=11111111-1111-4111-8111-111111111111&dataInicio=2026-11-01&dataFim=2026-11-30&page=1&pageSize=10 HTTP/1.1
Authorization: Bearer <accessToken>
```

Use `GET /api/setores` e `GET /api/categorias` para preencher seletores sem IDs fixos. O contrato completo está em [avisos-busca-filtros.md](docs/api/avisos-busca-filtros.md). A listagem `/api/avisos/meu-setor` conserva sua paginação e restrição ao setor autenticado.

### Gerenciamento — RF05, RF06 e RF07

ALUNO pode consultar avisos e categorias, mas recebe 403 nas operações de escrita. SETOR autenticado com vínculo institucional publica diretamente como `PUBLICADO`; o servidor define autor, setor e data. Título deve ter 5 a 200 caracteres, conteúdo 10 a 10000 e a categoria deve existir. Campos extras ou protegidos são rejeitados.

```http
POST /api/avisos HTTP/1.1
Authorization: Bearer <accessToken de SETOR>
Content-Type: application/json

{"titulo":"Inscrições abertas para monitoria","conteudo":"Estão abertas as inscrições para monitoria acadêmica.","categoriaId":"33333333-3333-4333-8333-333333333333"}
```

POST retorna 201 e `Location`. PATCH aceita apenas `titulo`, `conteudo` e `categoriaId`, exige ao menos um campo e retorna 200. DELETE retorna 204 sem corpo e altera o status para `ARQUIVADO`; o registro permanece no PostgreSQL e desaparece de RF02/RF03. Edição e arquivamento exigem aviso publicado do mesmo setor, com 404 uniforme para inexistente, arquivado ou de outro setor. `GET /api/categorias` fornece o seletor e `GET /api/avisos/meu-setor` oferece uma lista paginada para gestão. Veja [contrato completo](docs/api/avisos-gerenciamento.md).

## Testes e validações

```powershell
npm test
npm run build
npm run prisma:validate
```

Os testes não precisam de servidor HTTP manual nem de PostgreSQL: os módulos de auth e avisos recebem repositories em memória nos testes, enquanto a execução normal usa Prisma. Eles cobrem:

1. resposta 200 e contrato de `/api/health`;
2. resposta 404 padronizada para rota inexistente;
3. tratamento controlado de erro 500 sem vazamento de conteúdo interno;
4. login ALUNO/SETOR, entradas inválidas e credenciais incorretas;
5. `/me`, ausência/adulteração/expiração de token, usuário removido e mudança de perfil;
6. autorização `SETOR` em rota isolada e ausência de hashes nas respostas;
7. listagem publicada para ALUNO e SETOR, paginação, ordenação, lista vazia e parâmetros inválidos;
8. detalhe, UUID inválido, 404 para indisponíveis, tokens inválidos e proteção de dados.
9. publicação, edição, arquivamento, autorização por setor, campos protegidos, categorias e endpoints auxiliares.
10. busca literal, filtros por setor/categoria/período, combinações, contagem filtrada, autenticação e endpoint de setores.

Na validação da Etapa 1, 3 testes passaram, a migration foi aplicada e o seed foi executado duas vezes com sucesso. Na Etapa 2, a suíte chegou a 24 cenários aprovados. Na Etapa 3, 53 testes passaram. Na Etapa 4, a suíte chegou a 98 testes aprovados; publicação, edição, impedimento entre setores e arquivamento foram exercitados no PostgreSQL real com fixtures temporárias removidas ao final.

Na Etapa 5, a suíte chegou a 130 testes aprovados. Busca e filtros foram verificados no PostgreSQL real, incluindo caracteres especiais, dias locais, paginação e efeitos de publicação, edição e arquivamento; as fixtures temporárias foram removidas.

## Modelo de dados inicial

- `Usuario`: credenciais, perfil `ALUNO`, `SETOR` ou `ADMIN`, estado ativo, exigência de troca de senha, versão de sessão, matrícula opcional e vínculo opcional com setor;
- `Setor`: unidade institucional ativa ou inativa que possui usuários autorizados e avisos;
- `Categoria`: classificação reutilizável dos avisos;
- `Aviso`: conteúdo, status, setor responsável, categoria, autor e data de publicação.

UUIDs são usados como identificadores. E-mail, matrícula, sigla de setor e nome de categoria possuem restrições adequadas de unicidade. Índices antecipam listagens por status, data, setor, categoria e autor. `Anexo` e `Notificacao` permanecem planejados para etapas futuras.

## Estado atual e próximas etapas

Concluído nesta etapa:

- infraestrutura Express/TypeScript e segurança HTTP inicial;
- configuração e validação de ambiente;
- tratamento centralizado de erros;
- PostgreSQL, Prisma, migration e seed;
- healthchecks, testes e documentação técnica;
- RF01: login com bcrypt, JWT, `/me` e middlewares reutilizáveis de autenticação/autorização.
- RF02 e RF03: listagem paginada e detalhes de avisos publicados, ambos protegidos por JWT.
- RF05, RF06 e RF07: publicação, edição por setor e arquivamento lógico, com contratos para integração React.
- RF08 e RF09: busca em título/conteúdo e filtros por setor, categoria e período, com combinações e total filtrado.
- Etapa 6: interface React responsiva para RF01/02/03/05/06/07/08/09, integrada à API e validada no Chrome e PostgreSQL.
- Etapa 6.1: cadastro público ALUNO, bootstrap ADMIN, painel, setores, responsáveis, contas e troca obrigatória de senha.

Planejado, ainda não implementado:

- RF04 e RF11: anexos e notificações;

Recuperação pública de senha, envio de e-mail, criação de ADMIN pela interface e restauração de avisos arquivados não fazem parte desta etapa. Mudanças de senha, reset e desativação invalidam tokens pela versão de sessão; o logout descarta a sessão local. O modelo não possui tipo independente para filtro por tipo; busca parcial ainda não usa índice textual especializado. Consulte [qualidade da Etapa 6.1](docs/qualidade/etapa6.1.md).
