# API de autenticação — RF01

Base: `/api/auth`. As respostas são JSON. O módulo usa `jose` para JWT HS256 e `bcryptjs` para verificar hashes. O token contém `sub` (UUID), `perfil` (`ALUNO`, `SETOR` ou `ADMIN`), `versaoSessao`, `iat` e `exp`; não contém senha, hash, e-mail ou setor. A duração é configurada por `JWT_EXPIRES_IN` (padrão do exemplo: `1h`, retornado como `expiresIn: 3600`).

## POST /api/auth/login

Autenticação: não exigida. Corpo obrigatório:

```json
{
  "email": "usuario@exemplo.com",
  "senha": "<senha informada pelo usuário>"
}
```

`email` deve ser válido; o servidor remove espaços nas bordas e converte para minúsculas. `senha` deve ser uma string não vazia. Campos extras são rejeitados.

Resposta 200:

```json
{
  "accessToken": "<jwt assinado>",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "usuario": {
    "id": "55555555-5555-4555-8555-555555555555",
    "nome": "Aluno Demonstração",
    "email": "aluno.demo@scau.local",
    "perfil": "ALUNO",
    "setorId": null
  }
}
```

Para `SETOR`, `setorId` contém o UUID do setor associado. Um usuário SETOR sem vínculo institucional não recebe token.

| Status | Situação | `error.code` |
|---|---|---|
| 200 | credenciais válidas | — |
| 400 | formato/campos inválidos | `VALIDATION_ERROR` |
| 401 | e-mail ou senha inválidos, ou SETOR sem vínculo | `INVALID_CREDENTIALS` |
| 500 | falha inesperada | `INTERNAL_SERVER_ERROR` |

O erro 401 de credenciais usa sempre a mesma mensagem: `E-mail ou senha inválidos.` e não identifica se o e-mail existe.

Exemplo com `curl` (substitua a senha por um valor local, sem colocá-la em documentação ou logs):

```bash
curl -X POST http://localhost:3333/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"aluno.demo@scau.local","senha":"<senha local do seed>"}'
```

## GET /api/auth/me

Autenticação: obrigatória. Envie o token como `Authorization: Bearer <accessToken>`.

```bash
curl http://localhost:3333/api/auth/me \
  -H 'Authorization: Bearer <accessToken>'
```

Resposta 200: usuário atual no banco, apenas `id`, `nome`, `email`, `perfil`, `setorId`. O middleware consulta o PostgreSQL a cada requisição protegida. Assim, a resposta reflete alterações atuais, e um token de usuário removido ou com perfil alterado é rejeitado.

| Status | Situação | `error.code` |
|---|---|---|
| 200 | usuário autenticado | — |
| 401 | cabeçalho ausente ou sem `Bearer TOKEN` | `AUTHENTICATION_REQUIRED` |
| 401 | assinatura/algoritmo inválido, token expirado ou usuário indisponível | `INVALID_TOKEN` |
| 500 | falha inesperada no banco | `INTERNAL_SERVER_ERROR` |

Exemplo de erro:

```json
{
  "error": {
    "code": "INVALID_TOKEN",
    "message": "Token inválido ou expirado"
  }
}
```

## Autorização por perfil

Rotas protegidas usam `authenticate(repository, tokens)` seguido por `authorize('SETOR')` quando exigem esse perfil. O usuário sem token recebe 401; o usuário autenticado com outro perfil ou SETOR cujo vínculo institucional foi perdido recebe 403 (`FORBIDDEN`). A identidade e o `setorId` vêm do banco, não do corpo da requisição nem do token. O teste de autorização também usa rota isolada no ambiente de testes; não há rota administrativa demonstrativa em produção.

Para RF05–RF07, o service de avisos verifica o setor autenticado; PATCH e DELETE incluem o setor e o status publicado nas condições de escrita. O perfil `SETOR` sozinho não concede acesso aos avisos de outros setores. Consulte [avisos-gerenciamento.md](avisos-gerenciamento.md).

## Integração com React

O frontend distingue os perfis por `usuario.perfil` do login ou de `/me` e envia Bearer nas requisições protegidas. O JWT fica em `sessionStorage` na sessão da aba. Em implantação, use HTTPS e proteção contra XSS. Não há endpoint de logout no servidor; o frontend limpa a sessão local. Mudanças de senha, reset e desativação invalidam tokens pela versão de sessão persistida.

## Extensão da Etapa 6.1

Além de ALUNO e SETOR, `POST /api/auth/login` aceita ADMIN criado pelo bootstrap controlado. A resposta pública do usuário inclui `deveAlterarSenha`; `/api/auth/me` também reflete esse estado. Contas inativas e responsáveis de setores inativos recebem 401 genérico no login e perdem acesso com tokens anteriores. O JWT inclui `versaoSessao`, conferida com o banco a cada requisição; alterações de senha, reset e desativação invalidam tokens antigos. Cadastro público e troca de senha estão em [cadastro](cadastro.md); rotas administrativas em [administração](administracao.md).
