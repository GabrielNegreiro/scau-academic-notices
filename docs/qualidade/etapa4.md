# Atributos de qualidade — Etapa 4

Esta avaliação distingue mecanismos verificados no backend de resultados ainda sem medição ou teste visual.

| Atributo | Evidências verificadas | Limite da avaliação |
|---|---|---|
| Segurança | JWT e usuário atual no banco; perfil SETOR e vínculo exigidos; setor obtido da identidade; corpo estrito rejeita campos protegidos; PATCH e DELETE condicionados a ID, setor e `PUBLICADO`; 404 uniforme; respostas projetam apenas dados públicos | Não houve auditoria de segurança independente nem teste de invasão |
| Confiabilidade | Fluxo real PostgreSQL de criação, edição e arquivamento; categoria e relações válidas; tentativas de outro setor preservaram o aviso; arquivamento mantém registro e retira das consultas; erros inválidos tratados | A verificação real foi pontual, sem ensaio de carga ou falha de infraestrutura |
| Manutenibilidade | Rotas, controllers, services e repositories separados; interfaces injetáveis; projeção de RF03 reutilizada; testes sem banco para contratos e integração real complementar; documentação e rastreabilidade atualizadas | A facilidade de manutenção de longo prazo ainda depende da evolução do projeto |
| Eficiência de desempenho | Consultas condicionais por ID, setor e status; seleção de campos específicos; paginação no PostgreSQL; índices existentes para status, data e setor; nenhuma busca geral carregada para autorizar edição | Não foram medidos latência, throughput, memória ou plano de execução |
| Usabilidade | Contratos HTTP previsíveis; mensagens e campos inválidos identificados; categorias e área do próprio setor disponíveis; arquivamento lógico reduz perda definitiva | A interface, a confirmação U02 e a retenção visual dos dados U03 ainda não foram implementadas/testadas |

Foram executados os testes automatizados, build, validação do schema e fluxo real de PostgreSQL. O arquivo `docs/api/avisos-gerenciamento.md` define o contrato para a futura integração React.
