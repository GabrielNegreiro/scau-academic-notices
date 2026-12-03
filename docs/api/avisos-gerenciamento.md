# Gerenciamento de avisos — RF05, RF06 e RF07

Base: `/api`. Todos os endpoints exigem `Authorization: Bearer <accessToken>` obtido em `POST /api/auth/login`. O servidor consulta o usuário atual no banco a cada requisição. Apenas `SETOR` com vínculo institucional válido pode publicar, editar ou arquivar avisos. A autorização usa `setorId` da identidade autenticada, nunca um valor enviado pelo cliente.

## Publicar — `POST /api/avisos` (RF05)

```http
POST /api/avisos HTTP/1.1
Authorization: Bearer <accessToken>
Content-Type: application/json

{"titulo":"Inscrições abertas para monitoria","conteudo":"Estão abertas as inscrições para o programa de monitoria acadêmica.","categoriaId":"33333333-3333-4333-8333-333333333333"}
```

| Campo | Regra |
|---|---|
| `titulo` | obrigatório, string, espaços externos removidos, 5 a 200 caracteres |
| `conteudo` | obrigatório, string, espaços externos removidos, 10 a 10000 caracteres; somente espaços é inválido |
| `categoriaId` | obrigatório, UUID de categoria existente |

O corpo é estrito: campos extras, inclusive `id`, `autorId`, `setorId`, `status` e datas, recebem 400. O servidor determina autor, setor, status `PUBLICADO` e data de publicação. A resposta é **201 Created**, com `Location: /api/avisos/<id>` e a mesma projeção pública do detalhe RF03:

```json
{
  "id": "77777777-7777-4777-8777-777777777777",
  "titulo": "Inscrições abertas para monitoria",
  "conteudo": "Estão abertas as inscrições para o programa de monitoria acadêmica.",
  "status": "PUBLICADO",
  "dataPublicacao": "2026-12-02T12:00:00.000Z",
  "criadoEm": "2026-12-02T12:00:00.000Z",
  "atualizadoEm": "2026-12-02T12:00:00.000Z",
  "setor": { "id": "11111111-1111-4111-8111-111111111111", "nome": "Coordenação de Graduação", "sigla": "CGRAD" },
  "categoria": { "id": "33333333-3333-4333-8333-333333333333", "nome": "Acadêmico" },
  "autor": { "id": "66666666-6666-4666-8666-666666666666", "nome": "Agente de Setor Demonstração" }
}
```

IDs e datas acima são ilustrativos. O aviso fica imediatamente disponível em `GET /api/avisos` e `GET /api/avisos/:id` para ALUNO e SETOR autenticados.

## Editar — `PATCH /api/avisos/:id` (RF06)

`id` deve ser UUID. O corpo deve conter pelo menos um dos campos `titulo`, `conteudo` ou `categoriaId`, com as mesmas regras de validação da publicação. Campos extras e corpo vazio recebem 400. Apenas avisos `PUBLICADO` do setor autenticado são editáveis; outro usuário autorizado do mesmo setor pode editar. Autor, setor e data original de publicação são preservados. `atualizadoEm` segue a atualização automática do Prisma.

```http
PATCH /api/avisos/77777777-7777-4777-8777-777777777777 HTTP/1.1
Authorization: Bearer <accessToken>
Content-Type: application/json

{"titulo":"Prazo prorrogado para inscrições de monitoria"}
```

A resposta é **200 OK** com a representação pública completa atualizada, no mesmo formato da publicação. A consulta RF03 e o feed passam a mostrar os novos dados. Aviso inexistente, arquivado, indisponível ou de outro setor recebe o mesmo 404.

## Arquivar — `DELETE /api/avisos/:id` (RF07)

`id` deve ser UUID. Apenas SETOR vinculado ao setor responsável pode arquivar um aviso publicado. A resposta é **204 No Content**, sem corpo. A operação altera `status` para `ARQUIVADO`, mantendo o registro, autor, setor e relações no PostgreSQL. O aviso desaparece do feed e `GET /api/avisos/:id` retorna 404. Uma segunda exclusão também retorna 404. Não há restauração nesta etapa.

```http
DELETE /api/avisos/77777777-7777-4777-8777-777777777777 HTTP/1.1
Authorization: Bearer <accessToken>
```

A escrita no banco inclui simultaneamente ID, setor e status `PUBLICADO`, inclusive após a verificação prévia na edição. Assim, uma mudança concorrente de propriedade ou status não autoriza uma escrita fora do escopo.

## Endpoints auxiliares

### `GET /api/categorias`

ALUNO e SETOR autenticados recebem **200 OK**. A resposta contém categorias reais do PostgreSQL, ordenadas por nome e depois ID. O endpoint é somente leitura.

```json
{"data":[{"id":"33333333-3333-4333-8333-333333333333","nome":"Acadêmico","descricao":"Avisos acadêmicos"}]}
```

`descricao` pode ser `null`. Use os IDs dessa resposta no formulário, sem fixar categorias no frontend.

### `GET /api/avisos/meu-setor`

Exige SETOR autenticado e retorna **200 OK** com a mesma estrutura `{data, pagination}` de `GET /api/avisos`, restrita a avisos `PUBLICADO` do setor autenticado. Aceita somente `page` (padrão 1, inteiro positivo) e `pageSize` (padrão 20, 1 a 100). Ordena por publicação decrescente, nulos ao final, ID crescente em empate. Não aceita `setorId` na query. ALUNO recebe 403. A rota estática é registrada antes de `/:id`.

## Erros

| HTTP | Situação | `error.code` |
|---:|---|---|
| 400 | corpo, paginação ou UUID inválido | `VALIDATION_ERROR` |
| 400 | categoria UUID válida, mas inexistente | `CATEGORY_NOT_FOUND` |
| 401 | token ausente, inválido, expirado ou usuário indisponível | `AUTHENTICATION_REQUIRED` ou `INVALID_TOKEN` |
| 403 | ALUNO em escrita/área de gestão ou SETOR sem vínculo | `FORBIDDEN` |
| 404 | aviso inexistente, arquivado, indisponível ou de outro setor | `AVISO_NOT_FOUND` |
| 409 | conflito de integridade detectado pelo PostgreSQL/Prisma durante a escrita | `DATABASE_CONFLICT` |
| 500 | falha interna inesperada | `INTERNAL_SERVER_ERROR` |

Exemplo de validação: `{"error":{"code":"VALIDATION_ERROR","message":"Dados do aviso inválidos","details":[{"field":"titulo","message":"O título deve ter pelo menos 5 caracteres"}]}}`. Campos inválidos são indicados em `details`; para corpo vazio o campo é `body`. Categoria inexistente retorna `details: {"field":"categoriaId"}`. Os erros não incluem stack, token, senha ou detalhes internos do Prisma.

## Integração com React

Use `/api/categorias` para o seletor, `/api/avisos/meu-setor` para a área de gestão e `Location` ou `id` da resposta 201 para abrir o aviso publicado. Para editar, envie somente os campos alterados. Exiba as mensagens de validação por campo e preserve no formulário os dados digitados quando a API retornar 400; essa preservação visual (U03) depende do frontend.

Antes de DELETE, a interface deve mostrar o título e oferecer **Confirmar** e **Cancelar**. Envie DELETE somente após Confirmar; Cancelar não chama a API nem altera o banco. A confirmação visual U02 ainda precisa ser implementada e testada no frontend. Após 204, atualize a lista de gestão e o feed. Trate 404 como aviso não gerenciável e 401 como sessão que exige nova autenticação.
