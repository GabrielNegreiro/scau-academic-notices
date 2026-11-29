# Arquitetura inicial do SCAU

## Decisão arquitetural

O SCAU adota um **monólito modular em camadas**. Um único processo e uma única base de dados reduzem o custo operacional e cognitivo adequado a um projeto acadêmico, enquanto os módulos e as camadas evitam que regras HTTP, regras de negócio e persistência sejam misturadas.

Essa escolha atende ao momento atual: equipe pequena, requisitos conhecidos, implantação simples e necessidade de entregar pelo menos quatro funcionalidades integradas. Microsserviços adicionariam comunicação distribuída, observabilidade e consistência eventual sem benefício proporcional nesta etapa.

## Visão das camadas

```mermaid
flowchart TD
    FE[Frontend React futuro] -->|HTTP/JSON em /api| RT[Rotas Express]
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

O módulo `health` materializa a estrutura completa. Seu healthcheck principal não acessa o banco. O endpoint `/api/health/db` usa repository e service para testar uma conexão real, retornando 503 em vez de declarar um banco indisponível como saudável.

## Influência dos requisitos

- Perfis Aluno e Setor exigem separação futura entre autenticação, autorização e casos de uso.
- Publicação, edição e exclusão de avisos precisam validar autoria e setor no service, não na rota.
- Listagem, busca e filtros demandam índices e repositories especializados em consultas.
- Anexos e notificações são futuros módulos, por isso não foram modelados prematuramente.
- A integração com React exige contratos JSON previsíveis, CORS configurável e prefixo `/api`.
- Testabilidade levou à separação entre `app.ts`, que monta o Express, e `server.ts`, que abre a porta.

## Organização modular planejada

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

As regras condicionais — por exemplo, perfil `SETOR` exigir `setorId` e perfil `ALUNO` exigir matrícula — serão garantidas no service de criação/atualização de usuários na etapa de autenticação. Mantê-las na aplicação evita uma hierarquia de tabelas desnecessária, sem perder a semântica do domínio.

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

O frontend consumirá JSON por `/api`. `CORS_ORIGIN` permite cadastrar a origem do servidor React local e, em produção, a origem publicada. RF01 introduzirá token JWT e middleware de autenticação; os módulos de avisos exporão endpoints de leitura pública e operações protegidas para setores. A UI não acessará Prisma ou PostgreSQL diretamente.

