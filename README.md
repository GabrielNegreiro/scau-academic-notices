# SCAU — Sistema Centralizado de Avisos Universitários

O SCAU é uma plataforma web acadêmica para centralizar comunicados oficiais de setores universitários. O projeto busca reduzir a dispersão de avisos em canais diferentes e oferecer aos estudantes uma fonte organizada e confiável de informações.

Esta branch contém a **Etapa 1**: infraestrutura inicial do back-end. Ainda não há autenticação nem CRUD completo de avisos.

## Objetivo

Oferecer uma API modular que permita, nas próximas etapas:

- estudantes consultarem e encontrarem avisos;
- setores autorizados publicarem e gerenciarem seus comunicados;
- anexos, filtros, busca e notificações serem adicionados sem reorganizar toda a aplicação.

## Tecnologias

- Node.js (recomendado: 24 LTS; suporte declarado: `>=22 <26`) e npm;
- TypeScript 5.9 e Express 5;
- PostgreSQL 17 em Docker;
- Prisma ORM 7 com `@prisma/adapter-pg`;
- Zod, dotenv, CORS e Helmet;
- Vitest 4 e Supertest.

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

A justificativa completa e o diagrama estão em [docs/arquitetura/arquitetura-inicial.md](docs/arquitetura/arquitetura-inicial.md). A matriz de requisitos está em [docs/rastreabilidade/requisitos.md](docs/rastreabilidade/requisitos.md).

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

Edite `backend/.env` e defina `SEED_USER_PASSWORD` com uma senha local de pelo menos 12 caracteres antes de executar o seed. Não reutilize uma senha real. O `.env` é ignorado pelo Git.

Variáveis disponíveis:

| Variável | Uso |
|---|---|
| `DATABASE_URL` | conexão PostgreSQL usada pela API, Prisma e seed |
| `PORT` | porta HTTP da API |
| `NODE_ENV` | `development`, `test` ou `production` |
| `CORS_ORIGIN` | origens permitidas, separadas por vírgula; `*` libera todas |
| `JWT_SECRET` | reservada para RF01; não é usada nesta etapa |
| `SEED_USER_PASSWORD` | senha local transformada em hash bcrypt pelo seed |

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

### Endpoints atuais

| Método | Endpoint | Dependência do banco | Finalidade |
|---|---|---:|---|
| `GET` | `/api/health` | não | verifica o processo da API |
| `GET` | `/api/health/db` | sim | executa uma consulta real e retorna 503 se o banco falhar |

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

## Testes e validações

```powershell
npm test
npm run build
npm run prisma:validate
```

Os testes não precisam de servidor HTTP manual nem de PostgreSQL. Eles cobrem:

1. resposta 200 e contrato de `/api/health`;
2. resposta 404 padronizada para rota inexistente;
3. tratamento controlado de erro 500 sem vazamento de conteúdo interno.

Na validação desta etapa, os 3 testes passaram, o build passou, o schema foi validado, a migration foi aplicada e o seed foi executado duas vezes com sucesso. `/api/health` e `/api/health/db` foram exercitados contra o servidor compilado.

## Modelo de dados inicial

- `Usuario`: credenciais, perfil `ALUNO` ou `SETOR`, matrícula opcional e vínculo opcional com setor;
- `Setor`: unidade institucional que possui usuários autorizados e avisos;
- `Categoria`: classificação reutilizável dos avisos;
- `Aviso`: conteúdo, status, setor responsável, categoria, autor e data de publicação.

UUIDs são usados como identificadores. E-mail, matrícula, sigla de setor e nome de categoria possuem restrições adequadas de unicidade. Índices antecipam listagens por status, data, setor, categoria e autor. `Anexo` e `Notificacao` permanecem planejados para etapas futuras.

## Estado atual e próximas etapas

Concluído nesta etapa:

- infraestrutura Express/TypeScript e segurança HTTP inicial;
- configuração e validação de ambiente;
- tratamento centralizado de erros;
- PostgreSQL, Prisma, migration e seed;
- healthchecks, testes e documentação técnica.

Planejado, ainda não implementado:

- RF01: autenticação e autorização com JWT;
- RF02 e RF03: listagem e detalhes de avisos;
- RF05, RF06 e RF07: publicação, edição e exclusão por setor autorizado;
- RF04, RF08, RF09 e RF11: anexos, busca, filtros e notificações;
- integração do frontend React pela API HTTP sob `/api`.
