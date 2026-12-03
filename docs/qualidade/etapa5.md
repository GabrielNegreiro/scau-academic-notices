# Atributos de qualidade — Etapa 5

| Atributo | Evidência implementada e verificada | Limite / avaliação futura |
|---|---|---|
| Usabilidade | Total filtrado, lista vazia com 200, parâmetros inválidos identificados e seletores de setores/categorias por dados reais | U01 e U05 dependem de implementação e teste visual do frontend |
| Segurança | JWT obrigatório; Zod rejeita estruturas inesperadas; `PUBLICADO` imposto pelo service; Prisma parametriza consultas; `%`, `_` e `\` escapados; projeção pública preservada | Sem auditoria de invasão independente |
| Eficiência | Filtros, busca, paginação e contagem no PostgreSQL; campos selecionados; índices existentes em status/data, setor/status e categoria | `contains`/`ILIKE` pode não usar B-tree para substring; sem medição de latência ou plano de execução. Índice trigram pode ser avaliado se houver volume e necessidade concretos |
| Confiabilidade | Contagem e página usam o mesmo `where` em transação `RepeatableRead`; datas válidas e limites locais; alterações de publicação/edição/arquivamento refletidas na consulta real | Sem ensaio de carga ou falhas de infraestrutura |
| Manutenibilidade | Extensão do módulo `avisos`, camadas e injeção existentes; schema de parâmetros, filtros tipados, testes, documentação e rastreabilidade | Reavaliar estratégia textual se requisitos de escala ou relevância surgirem |

Foram executados testes HTTP automatizados e consulta real ao PostgreSQL com fixtures identificadas e removidas. Não foram realizadas medições de desempenho nem pesquisas de satisfação.
