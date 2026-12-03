# Frontend SCAU

Aplicação React/TypeScript das Etapas 6 e 6.1. A API, o PostgreSQL, a migration e o administrador inicial precisam estar preparados conforme o [README principal](../README.md).

```powershell
npm install
npm run dev -- --host localhost
```

Abra `http://localhost:5173`. O proxy Vite encaminha `/api` para `http://localhost:3333`; configure `CORS_ORIGIN=http://localhost:5173` no backend. `VITE_API_BASE_URL` pode alterar a URL da API em outros ambientes, conforme `.env.example`.

```powershell
npm run lint
npm test
npm run build
npm run test:e2e -- --workers=1
```

O E2E usa Chrome, API e banco reais com o seed local. Veja [arquitetura](../docs/arquitetura/frontend.md) e [testes](../docs/testes/frontend.md).

`/cadastro` cria conta ALUNO; `/alterar-senha` atende senhas temporárias; `/admin` abre o painel exclusivo ADMIN. O E2E administrativo também requer `ADMIN_NAME`, `ADMIN_EMAIL` e `ADMIN_PASSWORD` no `backend/.env` local, além de `npm run admin:bootstrap` executado.
