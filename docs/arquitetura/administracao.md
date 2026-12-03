# Arquitetura de cadastro e administração — Etapa 6.1

O monólito mantém a sequência **rota → controller → service → repository → Prisma → PostgreSQL**. Cadastro e troca de senha ampliam `auth`; setores, responsáveis, usuários e painel ficam em `modules/admin`. O frontend reutiliza `AuthProvider`, `ProtectedRoute`, `AppShell`, cliente HTTP, TanStack Query e componentes de formulário/feedback.

```mermaid
flowchart LR
  React[React: cadastro e ADMIN] --> HTTP[Cliente HTTP com JWT]
  HTTP --> Auth[Auth: registro, login, troca de senha]
  HTTP --> Admin[Admin: painel, setores e usuários]
  HTTP --> Avisos[Avisos: consultas e gestão SETOR]
  Auth --> Prisma[(Prisma/PostgreSQL)]
  Admin --> Prisma
  Avisos --> Prisma
```

## Modelo e migration

A migration `20261203010000_cadastro_administracao` adiciona ADMIN ao enum, `Usuario.ativo`, `Usuario.deveAlterarSenha`, `Usuario.versaoSessao` e `Setor.ativo`, todos com padrões compatíveis com registros anteriores. Também cria índice único em `lower(email)` e índices de consulta por estado. Não altera chaves nem remove relações. A migration foi aplicada ao banco existente; contagens de usuários, setores, avisos e categorias permaneceram 2, 2, 1 e 2, respectivamente, antes do bootstrap.

## Autenticação e sessão

O administrador inicial nasce somente pelo script `npm run admin:bootstrap` com `ADMIN_NAME`, `ADMIN_EMAIL` e `ADMIN_PASSWORD` locais. O script é idempotente, não promove conta com e-mail colidente e não sobrescreve a senha existente. Cadastro público cria apenas ALUNO; responsáveis são criados exclusivamente por ADMIN em setor ativo.

Login verifica senha, conta ativa e, para SETOR, setor ativo. Cada requisição protegida reconsulta o banco, confere perfil, estado e `versaoSessao` com o JWT. Mudanças de senha, reset e desativação de conta/setor incrementam a versão de sessão. Uma senha temporária bloqueia operações protegidas até troca por `/auth/change-password`. O frontend usa a mesma sessão para os três perfis; ADMIN vai ao painel, SETOR/ALUNO ao feed, e senha pendente à troca obrigatória.

## Consistência e autorização

`POST /auth/register` verifica e-mail antes da criação e trata conflito do índice único para a corrida concorrente. O cadastro de responsável bloqueia a linha do setor na transação e exige `ativo=true`. A escrita de avisos bloqueia usuário e setor na transação antes de publicar, editar ou arquivar; assim, uma desativação concorrente não atravessa a checagem. A API mantém `authorize('SETOR')` para gestão de avisos e `authorize('ADMIN')` nas rotas administrativas. ADMIN consulta avisos como os demais perfis, mas não publica.

Consultas administrativas são paginadas no banco; o painel usa `count` agregado. Listas e respostas selecionam campos públicos, sem hash ou token. Erros seguem o envelope HTTP existente. Não há e-mail, recuperação pública, exclusão física ou criação de outro ADMIN pela interface.
