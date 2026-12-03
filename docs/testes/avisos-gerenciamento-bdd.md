# Cenários BDD — gerenciamento de avisos

Os comportamentos da API abaixo foram cobertos por testes HTTP automatizados em `backend/tests/avisos-management.test.ts` e pelo fluxo real com PostgreSQL. As interações visuais U02 e U03 permanecem planejadas para o frontend.

## Cenário 1 — Publicar comunicado

- **Dado** que um usuário SETOR está autenticado e possui vínculo institucional válido
- **Quando** envia título, conteúdo e categoria válidos
- **Então** a API publica o aviso com HTTP 201
- **E** associa o autor e o setor autenticados
- **E** o aviso aparece no feed e no detalhe para o estudante autenticado.

**Evidência:** testes HTTP de publicação e integração real PostgreSQL — executado.

## Cenário 2 — Impedir publicação inválida (U03)

- **Dado** que um usuário SETOR está autenticado
- **Quando** tenta publicar sem preencher um campo obrigatório
- **Então** a API responde HTTP 400
- **E** informa o campo inválido em `error.details`
- **E** nenhum novo aviso é armazenado.

**Evidência:** testes HTTP de validação — executado no backend. Preservação visual do formulário — planejada para o frontend.

## Cenário 3 — Editar comunicado

- **Dado** que um usuário SETOR está autenticado
- **E** existe um aviso publicado pertencente ao seu setor
- **Quando** envia uma atualização válida
- **Então** a API persiste a alteração com HTTP 200
- **E** preserva autor, setor e data original de publicação.

**Evidência:** testes HTTP e integração real PostgreSQL — executado.

## Cenário 4 — Impedir alteração de outro setor

- **Dado** que um usuário SETOR está autenticado
- **E** existe um aviso pertencente a outro setor
- **Quando** tenta alterar ou excluir o aviso
- **Então** a API responde HTTP 404 nas duas operações
- **E** o registro original permanece inalterado.

**Evidência:** testes HTTP e verificação direta do registro PostgreSQL após as tentativas — executado.

## Cenário 5 — Excluir comunicado (U02)

- **Dado** que um usuário SETOR está autenticado
- **E** existe um aviso publicado de seu setor
- **Quando** solicita a exclusão pela API
- **Então** a API arquiva o registro e responde HTTP 204 sem corpo
- **E** o aviso deixa de aparecer no feed e no detalhe
- **E** seus dados permanecem no PostgreSQL com status `ARQUIVADO`.

**Evidência:** testes HTTP e consulta direta ao PostgreSQL — executado. Diálogo visual Confirmar/Cancelar antes do DELETE — planejado para o frontend.
