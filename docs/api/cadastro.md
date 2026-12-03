# Cadastro público e senhas — Etapa 6.1

## Cadastro de aluno

`POST /api/auth/register` é público e aceita exclusivamente `nome`, `email` e `senha`. Exemplo fictício:

```json
{"nome":"Estudante Exemplo","email":"estudante@example.com","senha":"SenhaSegura123!"}
```

O servidor remove espaços externos do nome, normaliza o e-mail para minúsculas e preserva a senha exatamente como recebida. Nome: 3–120 caracteres; e-mail válido: até 255; senha: 8 caracteres no mínimo e 72 bytes UTF-8 no máximo. O corpo é estrito: `perfil`, `setorId`, `ativo`, `deveAlterarSenha`, ID, hash e datas são recusados. O servidor fixa `perfil=ALUNO`, `ativo=true`, sem setor e grava hash bcrypt. A unicidade sem distinção de caixa é protegida por índice no PostgreSQL, inclusive em requisições concorrentes.

Resposta `201`: `{ "id", "nome", "email", "perfil": "ALUNO", "setorId": null, "ativo": true, "deveAlterarSenha": false }`, sem senha ou hash. Dados inválidos retornam 400; e-mail usado retorna 409. Após o registro, o aluno deve realizar login. A confirmação de senha existe somente no formulário React.

O cadastro público não confirma matrícula ou vínculo institucional: esse tipo de verificação depende de política futura. Não há cadastro público de SETOR ou ADMIN.

## Alteração de senha

`POST /api/auth/change-password` exige Bearer JWT e aceita `{ "senhaAtual": "...", "novaSenha": "..." }`. A senha atual deve corresponder ao hash; a nova deve atender ao limite de 8 caracteres e 72 bytes e ser diferente. Resposta 204 sem corpo. Credenciais erradas retornam 401; reutilização, 400; concorrência de mudança, 409. A atualização condicional incrementa `versaoSessao` e limpa `deveAlterarSenha`, invalidando tokens anteriores.

Enquanto `deveAlterarSenha=true`, a sessão pode consultar `/api/auth/me` e alterar a senha. Os demais endpoints protegidos retornam 403 `PASSWORD_CHANGE_REQUIRED`. A interface limpa a sessão após a troca e solicita novo login.
