# Cenários BDD — busca e filtros de avisos

Os comportamentos de API foram exercitados em `backend/tests/avisos-search.test.ts` e com fixtures temporárias no PostgreSQL real. Os estados visuais U01 e U05 permanecem planejados para o frontend.

## 1. Buscar aviso por palavra-chave — aprovado no backend

- **Dado** que um aluno está autenticado e existem avisos publicados
- **Quando** pesquisa uma palavra presente no título ou conteúdo
- **Então** a API retorna os avisos correspondentes com HTTP 200
- **E** informa o total filtrado em `pagination.total`.

**Obtido:** busca por título, conteúdo, parcial e capitalização passou nos testes e no PostgreSQL.

## 2. Filtrar por setor e categoria — aprovado no backend

- **Dado** que um usuário está autenticado
- **Quando** seleciona setor e categoria
- **Então** a API retorna somente avisos publicados compatíveis com ambos
- **E** informa a paginação calculada sobre os resultados filtrados.

**Obtido:** combinação e contagem verificadas nos testes e no PostgreSQL.

## 3. Pesquisa sem resultados — aprovado no backend

- **Dado** que um aluno está autenticado
- **Quando** pesquisa um termo sem correspondência
- **Então** a API retorna HTTP 200
- **E** retorna `data: []` e `pagination.total: 0`.

**Obtido:** 200 e total zero nos testes e no PostgreSQL. A mensagem visual “Nenhum aviso encontrado” (U05) permanece planejada.

## 4. Combinar busca e filtragem — aprovado no backend

- **Dado** que existem avisos de setores, categorias e datas diferentes
- **Quando** o usuário pesquisa um termo e aplica os filtros
- **Então** somente avisos que atendem a todas as condições são retornados.

**Obtido:** busca, setor, categoria e período combinados em consulta real ao PostgreSQL.

## 5. Ocultar avisos arquivados — aprovado no backend

- **Dado** que um comunicado foi arquivado
- **Quando** o usuário pesquisa um termo presente nele
- **Então** o comunicado não aparece no resultado.

**Obtido:** rascunho e arquivado ausentes dos resultados; publicação, edição e arquivamento alteraram a busca em tempo real. A apresentação visual dos filtros ativos e o feedback U01 permanecem planejados.
