# Busca e filtragem de avisos — RF08 e RF09

O endpoint existente `GET /api/avisos` aceita busca e filtros opcionais. ALUNO e SETOR precisam enviar `Authorization: Bearer <accessToken>`. Sem parâmetros, a resposta e o comportamento da Etapa 3 permanecem iguais. Todos os critérios são aplicados no PostgreSQL somente a avisos `PUBLICADO`.

| Parâmetro | Regra |
|---|---|
| `q` | texto opcional, espaços externos removidos, máximo 150 caracteres; vazio equivale a ausência de busca |
| `setorId` | UUID opcional; UUID válido sem resultados retorna lista vazia |
| `categoriaId` | UUID opcional; UUID válido sem resultados retorna lista vazia |
| `dataInicio` | dia real em `YYYY-MM-DD`, início inclusivo |
| `dataFim` | dia real em `YYYY-MM-DD`, inclui o dia inteiro por limite exclusivo no início do dia seguinte |
| `page` | inteiro positivo, padrão 1; deslocamento limitado ao suportado pelo banco |
| `pageSize` | inteiro de 1 a 100, padrão 20 |

Parâmetros desconhecidos, duplicados, arrays e objetos são rejeitados com 400. `dataInicio` não pode superar `dataFim`. Setor e categoria são combinados por **E**; a busca usa **OU** entre título e conteúdo. O filtro `PUBLICADO` é obrigatório e não pode ser alterado por query.

## Busca textual

`q` faz correspondência parcial e sem distinção entre maiúsculas e minúsculas em `titulo` ou `conteudo`, usando `contains`/`ILIKE` parametrizado pelo Prisma. `%`, `_` e `\` são escapados antes da consulta e representam caracteres literais, sem ampliar a pesquisa. Uma expressão semelhante a SQL é tratada como texto. Não há normalização de acentos: `matrícula` e `matricula` podem produzir resultados diferentes conforme o banco; a API não promete equivalência entre elas. Uma busca vazia ou só com espaços não adiciona condição textual.

```http
GET /api/avisos?q=monitoria&page=1&pageSize=10 HTTP/1.1
Authorization: Bearer <accessToken>
```

## Setor, categoria e período

Use `GET /api/setores` e `GET /api/categorias` para obter IDs reais para os seletores. Um UUID válido sem avisos correspondentes produz 200 e `data: []`. Os dias do período são interpretados no calendário **America/Fortaleza** e convertidos para instantes UTC antes da consulta. Assim, para novembro de 2026, `dataInicio=2026-11-01` significa `2026-11-01T03:00:00.000Z` inclusivo, e `dataFim=2026-11-30` significa limite exclusivo `2026-12-01T03:00:00.000Z`. Avisos com `dataPublicacao: null` não correspondem a um filtro de período.

```http
GET /api/avisos?q=monitoria&setorId=11111111-1111-4111-8111-111111111111&categoriaId=33333333-3333-4333-8333-333333333333&dataInicio=2026-11-01&dataFim=2026-11-30&page=1&pageSize=10 HTTP/1.1
Authorization: Bearer <accessToken>
```

O modelo não possui um atributo independente de **tipo de aviso**. RF09 cobre setor, categoria e período; tipo permanece uma possível extensão futura. Status não é usado como filtro público.

## Resposta, paginação e erros

A resposta preserva `{data, pagination}` de RF02. Cada item contém `id`, `titulo`, `resumo`, `status`, `dataPublicacao`, `setor` e `categoria`, sem conteúdo integral ou dados privados do autor. `pagination` contém `page`, `pageSize`, `total` e `totalPages`; o total considera os mesmos filtros usados na página. A ordem permanece publicação decrescente, datas nulas ao final e ID crescente em empate. Contagem e página são lidas em uma transação `RepeatableRead`.

Sem correspondências:

```json
{"data":[],"pagination":{"page":1,"pageSize":20,"total":0,"totalPages":0}}
```

| HTTP | Situação | `error.code` |
|---:|---|---|
| 200 | consulta válida, inclusive vazia | — |
| 400 | termo, UUID, data, intervalo, paginação ou estrutura inválidos | `VALIDATION_ERROR` |
| 401 | token ausente, inválido ou expirado | `AUTHENTICATION_REQUIRED` ou `INVALID_TOKEN` |
| 403 | SETOR cujo vínculo institucional foi perdido | `FORBIDDEN` |
| 500 | falha inesperada | `INTERNAL_SERVER_ERROR` |

Os erros 400 incluem `error.details` com o nome do parâmetro inválido. O endpoint `/api/avisos/meu-setor` mantém seu contrato anterior de paginação e o filtro obrigatório pelo setor autenticado; não aceita os novos critérios gerais.

## `GET /api/setores`

ALUNO e SETOR autenticados recebem 200 com setores reais, ordenados por `nome` e depois `id`. A resposta contém somente `id`, `nome` e `sigla`:

```json
{"data":[{"id":"11111111-1111-4111-8111-111111111111","nome":"Coordenação de Graduação","sigla":"CGRAD"}]}
```

Não há criação, edição ou exclusão de setores nessa API. Sem token válido, retorna 401.

## Integração com React

Mantenha o termo e os filtros ativos visíveis, mostre `pagination.total`, ofereça **Limpar filtros** e reinicie `page` em 1 quando os critérios mudarem. Uma lista vazia deve apresentar orientação como “Nenhum aviso encontrado”; 200 vazio não é erro. Trate separadamente carregamento e falhas. Um pequeno debounce na digitação pode reduzir requisições, mas depende do frontend. U01 (feedback da busca) e U05 (orientação sem resultados) ainda exigem implementação e validação visual.
