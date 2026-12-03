# Arquitetura do frontend — Etapa 6

## Extensão da Etapa 6.1

`/cadastro` adiciona registro público de ALUNO; `/alterar-senha` atende contas com senha temporária. As rotas `/admin`, `/admin/setores`, `/admin/setores/novo`, `/admin/setores/:id/editar`, `/admin/responsaveis/novo` e `/admin/usuarios` exigem ADMIN. `ProtectedRoute` redireciona senha pendente antes de renderizar outras páginas; `AppShell` mostra navegação conforme o perfil. O cliente HTTP e o `AuthProvider` continuam únicos para os três perfis. `features/admin/api.ts` centraliza contratos e chaves de cache. Veja [arquitetura administrativa](administracao.md).

## Visão geral

O frontend é uma aplicação React com TypeScript, Vite, Tailwind CSS, React Router e TanStack Query. A execução normal consome a API Express e o PostgreSQL por trás dela; os únicos dados simulados ficam nos testes de componentes. O projeto está em `frontend/`, separado do backend para permitir build e testes independentes.

```mermaid
flowchart LR
  U[Usuário no navegador] --> R[React Router e páginas]
  R --> A[AuthProvider e rotas protegidas]
  R --> Q[TanStack Query]
  Q --> H[Cliente HTTP e serviços de avisos]
  A --> H
  H --> V[Proxy Vite em desenvolvimento]
  V --> API[API Express]
  API --> DB[(PostgreSQL)]
```

## Organização

| Diretório | Responsabilidade |
|---|---|
| `src/pages` | Composição das páginas e fluxos de navegação |
| `src/components` | Layout, guarda de rota, estados e paginação reutilizáveis |
| `src/features/avisos` | Serviços de avisos, busca, filtros, formulário, cards e confirmação |
| `src/contexts` e `src/hooks` | Sessão autenticada e acesso ao contexto |
| `src/lib` | Cliente HTTP, erros e formatação de datas |
| `src/types` | Contratos TypeScript alinhados às respostas da API |
| `src/test` e `e2e` | Testes de interface e testes reais no navegador |

## Rotas e permissões

`/login` é pública. `/avisos` e `/avisos/:id` exigem sessão ALUNO ou SETOR. `/gerenciamento`, `/gerenciamento/novo` e `/gerenciamento/:id/editar` exigem SETOR. A guarda de rota melhora a experiência, e a API continua a aplicar autenticação, perfil e vínculo com o setor em cada operação. Rotas desconhecidas exibem estado 404.

O `AuthProvider` guarda o JWT em `sessionStorage`, restaura a identidade por `GET /auth/me`, remove sessão e cache no logout e ao receber 401, e não persiste a senha. O token dura somente na sessão da aba. O cliente HTTP adiciona Bearer, interpreta o envelope de erro da API, trata falhas de rede e respostas 204. Na implantação, HTTPS e política adequada de conteúdo devem proteger o tráfego e a execução da página.

## Dados e cache

`noticesApi` centraliza os endpoints. `noticeKeys` distingue listagem por parâmetros, detalhe, dados auxiliares e avisos do próprio setor. Busca, filtros e página do feed ficam na URL; uma mudança de critério volta à página 1. A busca usa atraso de 400 ms. Mutações de publicação, edição e arquivamento invalidam as consultas de avisos. O arquivamento mostra confirmação com o título antes de enviar DELETE.

O formulário usa React Hook Form e Zod para validação imediata. Erros de validação da API são associados aos campos, e os valores digitados permanecem após falha. O backend decide autor, setor, data e status; o frontend envia apenas título, conteúdo e categoria.

## Interface

A composição visual usa azul institucional, superfícies claras, hierarquia tipográfica, ícones Lucide e componentes com estados de carregamento, vazio, erro e sucesso. O menu lateral vira painel móvel. Os pontos de quebra incluem 1180, 900, 650 e 390 px. O CSS respeita preferência por movimento reduzido. Labels, foco visível, mensagens com papel semântico e diálogo nativo apoiam navegação por teclado.

Não foi encontrado no repositório um arquivo ou link do Figma. A identidade segue a direção visual descrita na solicitação da Etapa 6. Capturas reais estão em `docs/evidencias/frontend/`.
