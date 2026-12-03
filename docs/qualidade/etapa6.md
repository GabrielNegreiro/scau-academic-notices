# Atributos de qualidade — Etapa 6

| Atributo | Decisão e evidência | Limite |
|---|---|---|
| Usabilidade | Feedback de busca/filtros, chips ativos, limpeza, paginação, estados vazio/erro/carregamento, validação por campo e confirmação contextual de exclusão. Testes de componentes e Chrome cobrem os fluxos ALUNO e SETOR. | Avaliação com usuários reais ainda não foi realizada. |
| Segurança | Guarda de rotas por perfil, JWT em `sessionStorage`, retirada da sessão após 401 e logout, nenhum HTML arbitrário renderizado. A API valida autorização e setor. | `sessionStorage` pode ser acessado por script executado na mesma origem; implantação exige HTTPS, prevenção de XSS e política de conteúdo. |
| Confiabilidade | Cliente HTTP uniforme, mensagens de falha de rede/API, preservação dos dados do formulário após erro, invalidação de cache após mutações e teste de cancelamento sem DELETE. Fluxo E2E confere status no PostgreSQL. | Disponibilidade do banco e da API permanece dependência operacional. |
| Eficiência de desempenho | Build Vite otimizado, busca com atraso de 400 ms, cache de categorias/setores por cinco minutos, consultas paginadas e requisições abortáveis. | O bundle JavaScript ainda é único; divisão por rota pode ser feita se medições futuras justificarem. |
| Manutenibilidade | Tipos de contrato, serviços, chaves de consulta, contexto de sessão e componentes por responsabilidade. TypeScript estrito, lint, testes de interface e E2E. | Mudanças no contrato da API exigem atualização coordenada dos tipos e testes. |

As evidências quantitativas e os comandos de reprodução estão em `docs/testes/frontend.md`. RF04 (anexos) e RF11 (notificações) seguem fora do escopo desta etapa.
