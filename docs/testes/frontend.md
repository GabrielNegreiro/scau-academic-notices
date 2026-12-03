# Testes do frontend — Etapa 6

## Execução

```powershell
Set-Location frontend
npm install
npm run lint
npm test
npm run build
npm run test:e2e -- --workers=1
```

O teste no navegador usa Chrome, inicia API e Vite se necessário, carrega `backend/.env` localmente e requer PostgreSQL com migration e seed. `backend/.env` deve ter `DATABASE_URL` e `SEED_USER_PASSWORD`. O teste de escrita cria um aviso com título único, verifica a linha no banco e remove somente o registro de teste ao final. Não há credenciais ou dados reais em código versionado.

Na validação da Etapa 6, passaram **14 testes de interface**, **3 cenários E2E** e os **130 testes do backend**. Builds, lint, validação Prisma e `npm audit` de ambos os pacotes também passaram; as auditorias retornaram zero vulnerabilidades no momento da execução.

## Cobertura

| Camada | Cenários |
|---|---|
| Vitest + React Testing Library | Login válido/inválido, restauração e logout, proteção de rota/perfil, feed e estados, detalhe, busca/filtros e combinação, paginação, validação do formulário, publicação/edição, confirmação/cancelamento de exclusão e erros. |
| Playwright + API + PostgreSQL | ALUNO: login por Enter, feed, detalhe, busca e filtros combinados, acesso negado à gestão e logout. SETOR: publicação, edição, fechamento do modal por Escape com retorno do foco, cancelamento sem DELETE, confirmação de arquivo, consulta direta do status no banco e ausência no feed. Layout em 360, 390, 768, 1024 e 1440 px, sem rolagem horizontal. |
| Backend existente | Suíte HTTP e integração PostgreSQL das Etapas 1–5, inclusive 401/403, isolamento de setor e validação de escrita. |

## Evidências visuais

As capturas reais geradas pelo Playwright ficam em `docs/evidencias/frontend/`: login, feed, detalhe, filtros, gerenciamento, publicação, confirmação de exclusão e feed móvel. A pasta `frontend/test-results/` guarda traces de falha localmente e é ignorada pelo Git.

## Critérios de interpretação

O teste E2E confere respostas HTTP e estado persistido, além da presença de controles. A guarda de rota no navegador não substitui os testes de autorização da API. Os testes de componentes isolam a rede para cobrir estados difíceis de reproduzir de forma estável no banco, como indisponibilidade e validação.
