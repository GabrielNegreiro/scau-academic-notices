# API administrativa — Etapa 6.1

Todas as rotas abaixo exigem JWT de **ADMIN** ativo, sem troca de senha pendente. ALUNO e SETOR recebem 403. A API consulta a identidade no banco a cada requisição e não concede a ADMIN permissões de publicação.

| Método | Rota | Corpo ou parâmetros | Sucesso |
|---|---|---|---|
| GET | `/api/admin/dashboard` | — | 200, contagens agregadas `alunos`, `responsaveis`, `setoresAtivos`, `setoresInativos`, `avisosPublicados` |
| GET | `/api/admin/setores` | `page`, `pageSize` (1–50), `ativo=true/false` opcionais | 200, `data` e `pagination` |
| GET | `/api/admin/setores/options` | — | 200, setores ativos com ID, nome e sigla para o seletor |
| POST | `/api/admin/setores` | `{ "nome": "Setor Exemplo", "sigla": "EX" }` | 201, setor criado; `Location` |
| GET | `/api/admin/setores/:id` | UUID | 200, setor e totais de responsáveis/avisos |
| PATCH | `/api/admin/setores/:id` | `nome` e/ou `sigla` | 200, setor atualizado |
| PATCH | `/api/admin/setores/:id/status` | `{ "ativo": false }` | 200, setor atualizado |
| POST | `/api/admin/responsaveis` | `nome`, `email`, `setorId`, `senhaTemporaria` | 201, conta SETOR; `Location` |
| GET | `/api/admin/usuarios` | `page`, `pageSize`, `q`, `perfil`, `ativo` opcionais | 200, `data` e `pagination` |
| GET | `/api/admin/usuarios/:id` | UUID | 200, dados públicos da conta |
| PATCH | `/api/admin/usuarios/:id/status` | `{ "ativo": false }` | 200, conta atualizada |
| POST | `/api/admin/responsaveis/:id/reset-password` | `{ "senhaTemporaria": "..." }` | 204 sem corpo |

Corpos são validados estritamente por Zod. Nome de setor: 3–150 caracteres; sigla: 2–20 caracteres, letras/números/hífen, normalizada em maiúsculas e única no banco. `PATCH` de setor exige ao menos um campo. IDs inválidos retornam 400, registros ausentes 404 e conflitos de unicidade/estado 409. Paginação usa ordem por nome e ID, com 10 itens padrão.

Um responsável só pode ser criado para setor ativo; seu perfil e setor são definidos no servidor. A senha temporária exige 12–72 bytes UTF-8, maiúscula, minúscula, número e símbolo. Ela é armazenada apenas como hash bcrypt; a resposta não inclui a senha nem o hash. `deveAlterarSenha=true` obriga a troca antes de outras operações. A entrega da senha temporária ocorre fora do sistema por canal apropriado, pois esta etapa não envia e-mails.

Desativar uma conta ou setor interrompe o acesso imediatamente, inclusive de JWT já emitido. A mudança de estado incrementa a versão de sessão; reativar não restaura tokens antigos. Desativar setor mantém avisos e relacionamentos históricos e impede login de responsáveis vinculados. A listagem autenticada `/api/setores` continua incluindo setores inativos para permitir localizar avisos históricos; o seletor administrativo `/options` inclui apenas ativos. Não há exclusão física nem promoção de perfis. Contas ADMIN não podem ser desativadas pela interface nem por `PATCH /usuarios/:id/status`; reset de senha só aceita alvo SETOR.
