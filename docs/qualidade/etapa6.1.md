# Atributos de qualidade — Etapa 6.1

| Atributo | Decisão e evidência | Limite |
|---|---|---|
| Segurança | Perfis ALUNO/SETOR/ADMIN explícitos; cadastro público restrito; Zod estrito; hash bcrypt; revalidação de conta e setor em cada requisição; versão persistida invalida JWTs após mudanças; confirmação administrativa. | JWT no `sessionStorage` exige implantação com HTTPS e prevenção de XSS. Rate limiting não foi adicionado nesta etapa; deve ser definido antes de exposição pública. |
| Confiabilidade | Migration aditiva; índice único de e-mail normalizado; conflitos 409; transação com bloqueio do setor no cadastro de responsável e da conta/setor na escrita de avisos; E2E limpa apenas suas fixtures. | A integração depende da disponibilidade do PostgreSQL. |
| Usabilidade | Registro público, mensagens por campo, confirmação de senha, indicação de senha temporária, menus por perfil, ações de estado com confirmação e dados preservados após erro. | Não houve pesquisa com usuários nem auditoria formal WCAG. |
| Manutenibilidade | Módulos separados de autenticação, setores, usuários e painel; tipos, serviços e testes; frontend existente ampliado sem substituição. | Alterações nos contratos exigem atualização coordenada dos tipos React e documentação. |
| Eficiência | Consultas de usuários/setores paginadas; totais calculados no banco; `options` seleciona apenas campos de setores ativos; consultas React em cache. | Não foram feitas medições de carga ou latência. |

RF04 e RF11 continuam planejados. A listagem `/api/setores` inclui inativos para preservar filtros de avisos históricos; `/api/admin/setores/options` inclui somente ativos para novos responsáveis.
