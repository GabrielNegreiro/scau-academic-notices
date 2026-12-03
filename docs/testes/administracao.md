# Testes de cadastro e administração — Etapa 6.1

## Execução

```powershell
Set-Location backend
npm run prisma:migrate:deploy
npm run admin:bootstrap
npm test
npm run build
npm run prisma:validate
npm run test:migration:fresh
# Com a API iniciada e backend/.env local configurado:
npm run test:integration

Set-Location ../frontend
npm test
npm run build
npm run lint
npm run test:e2e -- --workers=1
```

`backend/tests/cadastro-admin.test.ts` cobre validação, campos proibidos, limite UTF-8 da senha, senha temporária, duplicidade, hash, senha reutilizada, contas inativas, setor inativo, ADMIN e paginação. Os 130 testes anteriores continuam na suíte.

`backend/tests/admin-real-flow.ts` usa API e PostgreSQL reais: cadastro público, unicidade, bloqueio de atribuição de perfil, login, criação/edição de setor, responsável, troca de senha, publicação, isolamento de ADMIN, conta/setor inativos, invalidação de tokens e reset. Usa títulos/e-mails identificáveis e remove apenas os registros do próprio teste, respeitando avisos → usuários → setor.

`backend/tests/migration-fresh.ts` cria um banco temporário com nome aleatório, aplica as migrations inicial e aditiva, confere tabelas vazias e o enum ADMIN e remove somente esse banco temporário. A migration também foi aplicada ao banco existente sem alteração das contagens anteriores ao bootstrap.

`frontend/src/test/admin.test.tsx` cobre registro, confirmação de senha, painel e dados da API, bloqueio ALUNO, senha temporária e cancelamento sem PATCH. `frontend/e2e/admin.spec.ts` valida no Chrome com PostgreSQL real: cadastro e busca pelo aluno, criação/edição/desativação/reativação de setor, cadastro e troca obrigatória de senha do responsável, publicação vinculada ao setor, consulta e filtro pelo aluno, bloqueio de gestão, desativação de conta e setor com invalidação da sessão anterior, preservação do aviso e redefinição de senha. Produz capturas em `docs/evidencias/administracao/`. Os três testes E2E da Etapa 6 permanecem.

Na validação desta etapa, passaram **146 testes de backend** (130 anteriores + 16 novos), **19 testes de frontend** (14 anteriores + 5 novos) e **4 E2E** (3 anteriores + 1 novo). O fluxo real de API e a migration em banco isolado também passaram.

Não são armazenadas senhas ou tokens nas capturas. O arquivo `backend/.env` e traces locais de falha são ignorados pelo Git.
