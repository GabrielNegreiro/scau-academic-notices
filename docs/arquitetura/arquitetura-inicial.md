# Arquitetura inicial do SCAU

## Decisão arquitetural

O SCAU adota um **monólito modular em camadas**. Um único processo e uma única base de dados reduzem o custo operacional e cognitivo adequado a um projeto acadêmico, enquanto os módulos e as camadas evitam que regras HTTP, regras de negócio e persistência sejam misturadas.

Essa escolha atende ao momento atual: equipe pequena, requisitos conhecidos, implantação simples e necessidade de entregar pelo menos quatro funcionalidades integradas. Microsserviços adicionariam comunicação distribuída, observabilidade e consistência eventual sem benefício proporcional nesta etapa.

## Visão das camadas

```mermaid
flowchart TD
    FE[Frontend React] -->|HTTP/JSON em /api| RT[Rotas Express]
    RT --> CT[Controllers]
    CT --> SV[Services]
    SV --> RP[Repositories]
    RP --> PC[Prisma Client]
    PC --> PG[(PostgreSQL)]

    CF[Configuração e ambiente] --> RT
    CF --> PC
    MW[Middlewares: CORS, Helmet, 404 e erros] --> RT
    CT -. erros .-> MW
    SV -. erros .-> MW
    RP -. erros .-> MW
```

O fluxo normal é unidirecional:

1. a rota associa URL e verbo ao controller;
2. o controller interpreta HTTP e escolhe o status da resposta;
3. o service aplica regras da aplicação sem depender de objetos HTTP;
4. o repository encapsula consultas e detalhes de persistência;
5. o Prisma traduz operações tipadas para PostgreSQL;
6. erros seguem para um middleware central, que padroniza a resposta.

Os módulos `health`, `auth` e `avisos` materializam essa estrutura. O healthcheck principal não acessa o banco. O endpoint `/api/health/db` usa repository e service para testar uma conexão real, retornando 503 em vez de declarar um banco indisponível como saudável.

## Influência dos requisitos

- Perfis Aluno e Setor exigem separação entre autenticação, autorização e casos de uso.
- Publicação, edição e exclusão de avisos precisam validar autoria e setor no service, não na rota.
- Listagem, busca e filtros demandam índices e repositories especializados em consultas.
- Anexos e notificações são futuros módulos, por isso não foram modelados prematuramente.
- A integração com React exige contratos JSON previsíveis, CORS configurável e prefixo `/api`.
- Testabilidade levou à separação entre `app.ts`, que monta o Express, e `server.ts`, que abre a porta.

## Organização modular atual e planejada

Cada capacidade será adicionada sob `src/modules`, por exemplo:

```text
modules/
├── auth/
├── avisos/
├── anexos/
├── notificacoes/
└── health/
```

Um módulo deve possuir apenas os arquivos exigidos pelos seus casos de uso. Não será criada uma abstração genérica de repository enquanto não houver repetição concreta que a justifique.

## Persistência e correspondência com a UML

Na UML conceitual, Aluno e Setor aparecem como especializações de Usuario. No modelo físico:

- `Usuario.perfil` representa a especialização de acesso por meio de `ALUNO` ou `SETOR`;
- dados próprios do aluno, hoje apenas matrícula, permanecem opcionais em `Usuario`;
- `Setor` é uma entidade institucional independente, pois um setor pode ter vários usuários autorizados e vários avisos;
- um `Usuario` com perfil `SETOR` pode referenciar a instituição por `setorId`;
- `Aviso` referencia separadamente o setor responsável e o usuário autor;
- `Categoria` possui relação um-para-muitos com `Aviso`.

As regras condicionais — por exemplo, perfil `SETOR` exigir `setorId` e perfil `ALUNO` exigir matrícula — deverão ser garantidas também no futuro service de criação/atualização de usuários. O login já rejeita um usuário `SETOR` sem `setorId`. Mantê-las na aplicação evita uma hierarquia de tabelas desnecessária, sem perder a semântica do domínio.

As exclusões de setor, categoria ou autor são restritas quando há avisos relacionados, preservando o histórico. A remoção do vínculo de um usuário com um setor usa `SET NULL`.

## Configuração do Prisma 7

O Prisma 7 foi configurado com:

- `prisma.config.ts` para URL, migrations e comando de seed;
- generator `prisma-client` com saída explícita em `src/generated/prisma`;
- `@prisma/adapter-pg` e driver `pg` para a conexão PostgreSQL;
- timeout de conexão de cinco segundos para que falhas sejam reportadas rapidamente;
- geração automática antes de desenvolvimento, build e testes.

O `package.json` fixa `effect` 3.22.1 por override. O Prisma 7.10.1 declara uma versão anterior exata, afetada por advisory de ReDoS; a atualização conserva a mesma linha principal da dependência e fez `npm install` concluir com zero vulnerabilidades conhecidas.

## Vantagens

- implantação e depuração simples;
- limites claros para testes e manutenção;
- regras de negócio independentes do transporte HTTP;
- persistência substituível ou simulável por interfaces de repository;
- crescimento incremental por módulos;
- contratos apropriados para o frontend React.

## Limitações e riscos

- o processo único escala como unidade e uma falha grave pode afetar todos os módulos;
- regras entre módulos precisam de disciplina para não criar acoplamento circular;
- o modelo atual não armazena anexos ou notificações;
- as invariantes condicionais dos perfis ainda dependem dos services futuros;
- o healthcheck do banco confirma conectividade, não mede latência ou capacidade.

Essas limitações são aceitáveis no escopo acadêmico atual. Se volume, equipe ou implantação independente de módulos se tornarem requisitos concretos, os limites existentes oferecem pontos naturais para extração.

## Integração futura com React

O frontend consumirá JSON por `/api`. `CORS_ORIGIN` permite cadastrar a origem do servidor React local e, em produção, a origem publicada. O módulo `auth` oferece login e `/me`; o módulo `avisos` oferece listagem e detalhes autenticados para ALUNO e SETOR, além de publicação, edição e arquivamento para SETOR autorizado. A UI não acessará Prisma ou PostgreSQL diretamente.

## Etapa 2 — autenticação e autorização

`auth.routes.ts` associa `/login` e `/me` aos controllers. `AuthController` valida a entrada com Zod e constrói a resposta HTTP. `AuthService` consulta o `AuthRepository`, compara a senha com bcrypt e pede ao `JwtTokenService` a assinatura HS256. O repository Prisma seleciona apenas os campos necessários; `/me` seleciona exclusivamente dados públicos. A aplicação aceita um `AuthRepository` injetado, permitindo testes com dados em memória sem tocar na base de desenvolvimento.

O middleware `authenticate` exige Bearer, verifica assinatura e expiração com `jose`, valida `sub` e `perfil`, consulta o usuário atual e projeta explicitamente apenas os campos públicos em `request.authUser`. Mudança de perfil ou remoção do usuário invalida o token; perda do vínculo institucional de SETOR produz 403. `authorize(...perfis)` compara o perfil atual e retorna 403 quando não há permissão. O service de gestão de avisos verifica que `request.authUser.setorId` corresponde ao setor do aviso antes da edição e o repository repete essa condição na escrita.

`JWT_SECRET` é obrigatório e precisa conter 32 bytes aleatórios em hexadecimal; `JWT_EXPIRES_IN` limita a duração entre 60 segundos e 24 horas. O algoritmo permitido na verificação é explicitamente `HS256`. Erros de login não revelam se um e-mail existe, e nenhuma resposta inclui `senhaHash`. A biblioteca `jose` foi escolhida por oferecer assinatura e verificação de JWT em ESM sem implementação criptográfica própria. O contrato HTTP completo está em `docs/api/autenticacao.md`.

## Etapa 3 — consulta de avisos e atributos de qualidade

`avisos.routes.ts` protege `/api/avisos` e `/api/avisos/:id` com o middleware `authenticate` existente. Um único `JwtTokenService` é compartilhado entre os módulos auth e avisos. `AvisosController` valida query e UUID com Zod; `AvisosService` escolhe exclusivamente `PUBLICADO`, monta o resumo e traduz datas; `PrismaAvisosRepository` faz as consultas, seleciona campos públicos e aplica paginação no PostgreSQL. `createApp` preserva a injeção de repositories, agora incluindo os de gestão e setores. O schema e as migrations não foram modificados.

### Segurança

Mecanismos implementados: JWT obrigatório para as duas consultas; verificação do usuário atual; filtro `PUBLICADO` na listagem e no detalhe; mesmo 404 para inexistente, rascunho ou arquivado; autor reduzido a `id` e `nome`, sem `email` ou `senhaHash`. Testes HTTP verificam esses contratos e a API foi consultada com usuários reais ALUNO e SETOR do seed. Isso evidencia regras de acesso, não substitui uma auditoria de segurança completa.

### Eficiência de desempenho

Mecanismos implementados: `count`, `skip` e `take` no Prisma, limite de 100 registros por página, ordenação estável por `dataPublicacao DESC NULLS LAST, id ASC` e seleção dos campos necessários. O índice existente `(status, dataPublicacao)` auxilia a filtragem; sua utilidade para a ordenação completa depende do plano do PostgreSQL. A contagem e a página são lidas em transação `RepeatableRead` para manter um retrato coerente. O texto integral é selecionado na listagem para derivar o resumo, pois ainda não existe campo próprio de prévia. Não foram medidos tempo de resposta, plano de execução ou consumo de memória; portanto, não há alegação de meta de latência.

### Manutenibilidade

Mecanismos implementados: rota, controller, service e repository separados; autenticação reutilizada; repositories injetáveis; testes sem dependência de banco descartável; contratos e requisitos rastreados em `docs/api/avisos-consulta.md` e `docs/rastreabilidade/requisitos.md`. A Etapa 4 acrescentou operações de gestão no mesmo módulo e modelo, com regras de autorização por setor.

## Etapa 4 — gestão de avisos

`avisos.routes.ts` registra POST, PATCH e DELETE sob `/api/avisos` com autenticação e `authorize('SETOR')`. `AvisosManagementController` valida corpo e UUID com Zod e escolhe 201, 200 ou 204. `AvisosManagementService` exige vínculo institucional, verifica categoria e decide a autorização. `PrismaAvisosManagementRepository` executa as operações no PostgreSQL; PATCH e DELETE usam `updateMany` condicionado a ID, setor e status `PUBLICADO`. A projeção pública do detalhe RF03 é reutilizada, evitando dados privados nas respostas. A aplicação aceita um repository de gestão injetado para testes HTTP sem banco.

`GET /api/categorias` fornece categorias existentes sem mutação. `GET /api/avisos/meu-setor` reutiliza a consulta paginada RF02 com filtro obrigatório do setor autenticado. O schema Prisma e as migrations não foram alterados. O arquivamento preserva o registro e o remove das consultas de publicados. A antiga sequência conceitual de publicação incluía notificações; esse passo ainda não existe porque RF11 permanece planejado. Os contratos, BDD e evidências dos cinco atributos de qualidade estão em `docs/api/avisos-gerenciamento.md`, `docs/testes/avisos-gerenciamento-bdd.md` e `docs/qualidade/etapa4.md`.

### Correspondência com os diagramas de domínio e sequência

O diagrama abaixo representa as relações físicas usadas por RF05–RF07. Na modelagem conceitual, ALUNO e SETOR eram especializações de usuário; no schema real são valores de `Usuario.perfil`. O diagrama conceitual anterior não está versionado neste repositório.

```mermaid
classDiagram
    class Usuario {
      UUID id
      PerfilUsuario perfil
      UUID setorId
    }
    class Setor {
      UUID id
      string nome
    }
    class Categoria {
      UUID id
      string nome
    }
    class Aviso {
      UUID id
      string titulo
      string conteudo
      StatusAviso status
      DateTime dataPublicacao
    }
    Setor "1" --> "0..*" Usuario : vincula
    Setor "1" --> "0..*" Aviso : responde
    Usuario "1" --> "0..*" Aviso : autoria
    Categoria "1" --> "0..*" Aviso : classifica
```

A sequência implementada para publicação termina após persistir e responder. O passo de gerar notificações, presente na sequência conceitual anterior, pertence a RF11 e não foi implementado.

```mermaid
sequenceDiagram
    actor Setor
    participant R as Rota + autenticação
    participant C as ManagementController
    participant S as ManagementService
    participant P as ManagementRepository
    participant DB as PostgreSQL
    Setor->>R: POST /api/avisos + JWT
    R->>C: identidade SETOR atual
    C->>S: dados validados + identidade
    S->>P: categoryExists(categoriaId)
    P->>DB: SELECT categoria
    S->>P: createPublished(autor, setor, data do servidor)
    P->>DB: INSERT Aviso PUBLICADO
    P-->>S: aviso público
    S-->>C: representação RF03
    C-->>Setor: 201 + Location
```

## Etapa 5 — busca e filtragem

`AvisosController.list` valida a query com Zod; `AvisosService.listSearch` transforma os critérios em filtros tipados e converte dias de `America/Fortaleza` em limites UTC. `PrismaAvisosRepository.list` mantém `status = PUBLICADO`, combina termo em título/conteúdo por OR e aplica setor, categoria e período por AND. A mesma condição `where` é usada por `count` e `findMany` na transação `RepeatableRead`, com `skip`, `take`, ordenação anterior e projeção pública. O termo é escapado para que `%`, `_` e `\` sejam literais no `ILIKE` parametrizado pelo Prisma. `/meu-setor` usa o caminho anterior com filtro obrigatório do setor autenticado. `GET /api/setores` acrescenta controller, service e repository pequenos no mesmo módulo para alimentar o seletor React sem expor usuários vinculados.

O schema e as migrations permanecem iguais. Os índices `(status, dataPublicacao)`, `(setorId, status)` e `categoriaId` já existiam; buscas por substring podem exigir índice trigram no futuro se medições justificarem. Não foram feitas medições de latência ou capacidade. Contrato, BDD e avaliação de qualidade da etapa estão em `docs/api/avisos-busca-filtros.md`, `docs/testes/avisos-busca-filtros-bdd.md` e `docs/qualidade/etapa5.md`.

## Atualização da Etapa 6.1

O enum `PerfilUsuario` agora inclui ADMIN. `Usuario` possui `ativo`, `deveAlterarSenha` e `versaoSessao`; `Setor` possui `ativo`. A migration aditiva e o módulo administrativo preservam as relações e avisos anteriores. O bootstrap inicial de ADMIN é controlado por ambiente, separado do cadastro público. As rotas administrativas têm autorização explícita, e o módulo de autenticação revalida conta, setor e versão de sessão no banco. O diagrama atualizado está em [administração](administracao.md).

