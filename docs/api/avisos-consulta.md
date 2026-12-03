# Consulta de avisos — RF02 e RF03

Base da API: `/api`. Os endpoints abaixo exigem o token da autenticação RF01 no cabeçalho `Authorization: Bearer <accessToken>`. Tanto `ALUNO` quanto `SETOR` podem consultar avisos publicados. O gerenciamento da Etapa 4 está em [avisos-gerenciamento.md](avisos-gerenciamento.md); os parâmetros de busca e filtragem da Etapa 5 estão em [avisos-busca-filtros.md](avisos-busca-filtros.md).

## GET /api/avisos — RF02

Lista somente avisos com `status = PUBLICADO`. A consulta sem parâmetros preserva o contrato original; `q`, `setorId`, `categoriaId`, `dataInicio` e `dataFim` são opcionais e estão descritos no contrato de busca e filtros.

| Query parameter | Padrão | Regra |
|---|---:|---|
| `page` | `1` | inteiro positivo; o deslocamento deve caber no limite de paginação do PostgreSQL |
| `pageSize` | `20` | inteiro entre 1 e 100 |

Valores inválidos, parâmetros duplicados e parâmetros desconhecidos retornam 400. A ordenação é `dataPublicacao` decrescente, com datas nulas ao final; empates são resolvidos por `id` crescente. O banco aplica `skip` e `take` antes de enviar os registros. `total` conta apenas avisos publicados que correspondem aos critérios informados; `totalPages` é `ceil(total / pageSize)` e vale `0` quando não há resultados. Uma página além do fim retorna `data: []`, preservando o total e a página solicitada.

Cada item contém `id`, `titulo`, `resumo`, `status`, `dataPublicacao`, `setor` (`id`, `nome`, `sigla`) e `categoria` (`id`, `nome`). O resumo é derivado do conteúdo real: espaços consecutivos viram um espaço, bordas são removidas, os primeiros 160 caracteres Unicode são mantidos e `…` é acrescentado quando há truncamento. O conteúdo persistido não é alterado.

Exemplo:

```http
GET /api/avisos?page=1&pageSize=20 HTTP/1.1
Authorization: Bearer <accessToken>
```

```json
{
  "data": [
    {
      "id": "77777777-7777-4777-8777-777777777777",
      "titulo": "Período de ajuste de matrícula",
      "resumo": "Consulte o calendário acadêmico para verificar os prazos de ajuste.",
      "status": "PUBLICADO",
      "dataPublicacao": "2026-11-29T12:00:00.000Z",
      "setor": {
        "id": "11111111-1111-4111-8111-111111111111",
        "nome": "Coordenação de Graduação",
        "sigla": "CGRAD"
      },
      "categoria": {
        "id": "33333333-3333-4333-8333-333333333333",
        "nome": "Acadêmico"
      }
    }
  ],
  "pagination": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1 }
}
```

`dataPublicacao` é ISO 8601 UTC ou `null` se o registro publicado não possuir data. Rascunhos e avisos arquivados nunca entram em `data` ou `total`.

## GET /api/avisos/:id — RF03

`id` deve ser um UUID. A consulta retorna somente um aviso publicado, com o texto integral, datas ISO 8601, setor, categoria e autor (`id` e `nome`). Nenhum e-mail, matrícula ou hash do autor é incluído.

```http
GET /api/avisos/77777777-7777-4777-8777-777777777777 HTTP/1.1
Authorization: Bearer <accessToken>
```

```json
{
  "id": "77777777-7777-4777-8777-777777777777",
  "titulo": "Período de ajuste de matrícula",
  "conteudo": "Consulte o calendário acadêmico para verificar os prazos de ajuste.",
  "status": "PUBLICADO",
  "dataPublicacao": "2026-11-29T12:00:00.000Z",
  "criadoEm": "2026-11-29T12:00:00.000Z",
  "atualizadoEm": "2026-11-29T12:00:00.000Z",
  "setor": { "id": "11111111-1111-4111-8111-111111111111", "nome": "Coordenação de Graduação", "sigla": "CGRAD" },
  "categoria": { "id": "33333333-3333-4333-8333-333333333333", "nome": "Acadêmico" },
  "autor": { "id": "66666666-6666-4666-8666-666666666666", "nome": "Agente de Setor Demonstração" }
}
```

As datas do exemplo ilustram o formato; os valores reais de criação e atualização vêm do registro persistido. Aviso inexistente, `RASCUNHO` e `ARQUIVADO` recebem o mesmo 404 (`AVISO_NOT_FOUND`), sem revelar conteúdo ou estado.

## Erros

| HTTP | Situação | Código JSON |
|---:|---|---|
| 200 | consulta concluída, inclusive lista vazia | — |
| 400 | paginação inválida, parâmetro desconhecido ou UUID malformado | `VALIDATION_ERROR` |
| 401 | token ausente, inválido, expirado ou usuário indisponível | `AUTHENTICATION_REQUIRED` ou `INVALID_TOKEN` |
| 404 | aviso inexistente ou não publicado | `AVISO_NOT_FOUND` |
| 500 | falha interna inesperada | `INTERNAL_SERVER_ERROR` |

Exemplo de 404:

```json
{ "error": { "code": "AVISO_NOT_FOUND", "message": "Aviso não encontrado" } }
```

## Integração com React

Use o `accessToken` obtido em `POST /api/auth/login` nas duas consultas. A listagem fornece `id` para abrir os detalhes. Use `pagination.totalPages` para habilitar navegação entre páginas e trate `data: []` como resultado válido. `dataPublicacao` pode ser `null`; não assuma a presença de anexos, busca ou filtros. Recarregue `/api/auth/me` conforme o fluxo de sessão definido pelo frontend. Em implantação, use HTTPS e uma estratégia segura para armazenamento do token.
