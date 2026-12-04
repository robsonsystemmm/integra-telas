# INTEGRA – Relatórios: levantamento e padrão

Tela de referência: `telas/relatorios.html` (Central de relatórios). Todo relatório tem **Exportar PDF** e **Exportar Excel (.xlsx)**, geram exatamente a tabela da tela, com os filtros aplicados, e ficam registrados na auditoria.

## 1. Padrão de todo relatório

| Item | Regra |
|---|---|
| Escolha | **1º o projeto** (lista ou digitação com autocompletar, como na Distribuição de itens); só depois grupo (Projetos, Distribuição, Financeiro, RH) → relatório → filtros. Sem projeto escolhido, nenhum relatório aparece |
| Dados | Vêm do projeto importado e das tabelas do sistema; só o que a pessoa pode ver (Meus projetos ou Todos os projetos) |
| Tela | Tabela com linha de total quando faz sentido; mensagem clara quando não há dados |
| PDF | Cabeçalho INTEGRA, título, descrição, filtros usados, quem emitiu e quando, paginação, rodapé "uso restrito" |
| Excel | Mesma estrutura; números e valores como número (somáveis), percentual como %, linha de total |
| Permissão | Ver o relatório = permissão Visualizar do módulo. Exportar = nova ação **Exportar** da matriz (adicionada sob este pedido); perfil sem Exportar vê, mas o botão fica desabilitado |
| Auditoria | Cada exportação grava quem, quando, relatório, filtros e número de linhas (retenção de 5 anos) |
| LGPD | Beneficiários aparecem só como números (inclui menores de idade); nenhum relatório traz nome de beneficiário |
| Projeto | Todo relatório é do projeto escolhido no passo 1; o nome e o número do projeto saem no cabeçalho do PDF e do Excel. O projeto escolhido é lembrado (e vai na URL) |
| Acessibilidade | Tabela com legenda e cabeçalhos, navegação por teclado, alvos de 44 px |

## 2. Catálogo (57 relatórios feitos na tela: 20 originais + 37 adicionais)

### Projetos (permissão: Projetos)
| Relatório | Colunas principais | Filtros | Fonte |
|---|---|---|---|
| Ficha do projeto | Campo, Valor (proposta, proponente, valores, público, vigência, abrangência) | projeto | projetos, proponentes |
| Localidades e IDH | Cidade, UF, IDH, ano, habitantes, ano, núcleos | projeto | projeto_localidades |
| Núcleos e turmas | Núcleo, localidade, modalidade, dias, turmas, beneficiários | modalidade | nucleos, turmas |
| Vagas por modalidade | Modalidade, vagas, % das vagas, turmas, núcleos | projeto | projeto_modalidades, turmas |
| Carga horária semanal prevista | Núcleo, modalidade, turmas, aulas/sem., min./aula, horas/sem. | projeto | turmas |
| Opções e eventos do formulário | Grupo, opção, marcada | só marcadas ou todas | projeto_opcoes, projeto_eventos |

### Distribuição de itens (permissão: Projetos > Estruturação)
| Relatório | Colunas principais | Filtros | Fonte |
|---|---|---|---|
| Saldo dos itens distribuíveis | Item, grupo, total, distribuído, saldo, %, situação (sem saída, parcial, zerado, excedido) | grupo, situação (com saldo, zerado, sem saída, excedido), busca | orcamento_itens, distribuicoes |
| Distribuição por destino | Cidade, núcleo, turma, modalidade, item, qtd. | cidade, grupo, busca | distribuicoes |
| Resumo por núcleo | Núcleo, localidade, itens diferentes, unidades | projeto | distribuicoes |
| Histórico de saídas | Data, item, destino, qtd., observação | projeto | distribuicoes |

Regra: o total de um item não pode ser reduzido abaixo do já distribuído (ver IMPORTACAO.md §12). Quando isso aparece nos dados, o relatório de saldo mostra a situação **Excedido** e um aviso acima da tabela.

### Financeiro (permissão: Financeiro > Relatórios)
| Relatório | Colunas principais | Filtros | Fonte |
|---|---|---|---|
| Orçamento por tipo de despesa | Tipo, itens, valor, % do repasse | projeto | orcamento_itens |
| Itens do orçamento | Nº, tipo, item, qtd., unitário, total, fornecedor escolhido | tipo, busca | orcamento_itens, cotacoes |
| Comparativo de cotações | Item, cotações 1 a 3, escolhida, menor, economia vs. maior, é a menor? | tipo, situação, busca | cotacoes |
| Fornecedores cotados | Empresa, CNPJ, CNPJ válido, cotações, itens escolhidos, valor | projeto | cotacoes |
| Repasse e fechamento da planilha | GND3, GND4, repasse, gasto, sobra | projeto | projetos, orcamento_itens |
| Custo por beneficiário | Tipo, valor, valor por beneficiário | projeto | orcamento_itens, projetos |
| Conferências e alertas da planilha | Nível, onde, o que foi encontrado | projeto | importação |

### RH (permissão: RH; pessoas reais ficam para depois)
| Relatório | Colunas principais | Filtros | Fonte |
|---|---|---|---|
| Quadro de cargos previsto | Cargo, tipo, carga, qtd., meses, remuneração + encargos, ticket, total, % | projeto | cargos_rh, cargo_itens |
| Custo de RH por tipo de cargo | Tipo, pessoas previstas, custo, % | projeto | cargos_rh |
| Horas semanais previstas da equipe | Cargo, carga, qtd., horas/semana | projeto | cargos_rh |

### Relatórios adicionais (arquivo `relatorios-integra-extra.js`, mesmo padrão e mesmas permissões)

**Projetos (permissão: Projetos)**
| Relatório | O que mostra |
|---|---|
| Indicadores-chave do projeto | Valor, beneficiários, cidades, núcleos, turmas, horas, vigência e custos médios |
| Resumo por cidade | Núcleos, turmas, vagas, habitantes, IDH e vagas por 10 mil habitantes |
| Lista de turmas | Cada turma: núcleo, cidade, modalidade, dias, vagas e horas (filtros: núcleo, modalidade) |
| Turmas por dia da semana | Núcleos, turmas e vagas com aula em cada dia |
| Vagas por núcleo e modalidade | Quadro cruzado núcleo × modalidade |
| Vagas por núcleo | Ranking de núcleos por vagas, vagas por turma e % do total |
| Carga horária por modalidade | Horas por semana e estimativa de horas na execução |
| Ranking das cidades por IDH | Faixa de desenvolvimento, habitantes e vagas |
| Vigência e fases | Meses de estruturação e execução |
| Completude do cadastro | Campos principais preenchidos ou pendentes |

**Distribuição (permissão: Projetos > Estruturação)**
| Relatório | O que mostra |
|---|---|
| Resumo por grupo de itens | Itens, unidades, distribuído, saldo e valor por grupo |
| Extrato por turma | Folha de cada turma com o que recebeu (filtros: núcleo, grupo) |
| Turmas que ainda não receberam itens | Turmas sem nenhuma saída |
| Distribuição por modalidade | Unidades por modalidade e grupo |
| Valor distribuído por núcleo | Quantidade × valor unitário por núcleo |
| Saídas por data | Saídas e unidades por dia |
| Itens com saldo baixo | Saldo restante abaixo de 10%, 25% ou 50% (só itens com saída; excedidos ficam no relatório de saldo) |
| Equilíbrio entre turmas | Unidades por turma × média do projeto |
| Itens por núcleo | Quadro cruzado item × núcleo, com total e saldo |

**Financeiro (permissão: Financeiro > Relatórios)**
| Relatório | O que mostra |
|---|---|
| Curva ABC do orçamento | Itens por valor, % acumulado e classe A/B/C |
| Maiores itens do orçamento | Top 5, 10 ou 20 |
| Itens sem cotação | Itens com preço de referência |
| Preço escolhido × média das cotações | Diferença em reais e % |
| Dispersão das cotações | Menor, maior e amplitude por item |
| Itens por faixa de valor | Quantidade e valor por faixa |
| Composição do repasse | Pessoal, encargos, materiais, serviços, eventos e alimentação |
| Indicadores de custo | Por beneficiário, núcleo, turma, mês, hora de aula e pessoa da equipe |
| Concentração por fornecedor | Participação e % acumulado, por CNPJ |
| CNPJ de fornecedores a conferir | Cotações com CNPJ inválido |
| Memória de cálculo dos itens | Como cada quantidade foi calculada |
| Eventos e alimentação | Itens com custo por núcleo e por beneficiário |

**RH (permissão: RH)**
| Relatório | O que mostra |
|---|---|
| Custo mensal por cargo | Custo mensal do cargo e por pessoa |
| Encargos sobre a remuneração | Remuneração, encargos e % |
| Pessoas-mês por cargo | Quantidade × meses |
| Beneficiários por profissional | Vagas por professor, monitor e equipe |
| Tickets da equipe (transporte) | Valor por dia, quantidade e total por função |
| Peso do pessoal no repasse | Pessoal, tickets e demais despesas |

Observações: horas na execução e custo por hora de aula são **estimativas** (horas por semana × meses × 52 ÷ 12, sem descontar feriados) e o relatório avisa disso. "Turmas por dia" conta a turma em cada dia em que tem aula.

## 3. Demais possibilidades (levantadas, ainda não desenhadas)

Dependem de dados que o sistema só terá depois da importação (execução real) ou de módulos ainda fora do escopo.

| Grupo | Relatório | O que mostra | Depende de |
|---|---|---|---|
| Projetos | Carteira de projetos | Todos os projetos juntos: valor, vigência, núcleos, vagas, situação (único relatório fora da regra "um projeto por vez") | mais de um projeto importado |
| Projetos | Vigência e prazos | Projetos por data de término e fase (estruturação, execução) | datas reais de início |
| Projetos | Equipe do projeto | Responsável e equipe de cada projeto | tela Equipe do projeto (já existe) |
| Projetos | Atendimento realizado × previsto | Frequência e beneficiários ativos por turma | módulo Execução |
| Projetos | Metas e indicadores | Metas atingidas por projeto | módulo Execução |
| Projetos | Prestação de contas | Pendências, documentos e prazos | módulo Prestação de contas |
| Distribuição | Projeção de reposição | Itens com saldo baixo | parâmetro de saldo mínimo |
| Financeiro | Execução orçamentária | Previsto × lançado × saldo por item | módulo Lançamentos |
| Financeiro | Fluxo mensal | Desembolso por mês | cronograma de desembolso |
| Financeiro | Lançamentos por fornecedor | Pagamentos por empresa | módulo Lançamentos |
| RH | Pessoas por cargo (real × previsto) | Quem ocupa cada vaga | cadastro de pessoas (RH completo) |
| Acesso | Usuários por perfil e situação | Quem tem acesso e a qual perfil | telas de Usuários e Perfis (já existem) |
| Acesso | Cadastros pendentes e tempo de espera | Fila de autorização | tela Cadastros pendentes |
| Acesso | Auditoria | Quem, quando, valor antigo e novo (5 anos) | tela Auditoria (já tem exportação) |
| Acesso | Exportações realizadas | Quem exportou qual relatório e quando | registro de exportação |
| Importação | Histórico de importações | Proposta, arquivos, operador, resultado de aceitação, alertas decididos | log de importação |

## 4. Formato de exportação

- **PDF** gerado no navegador pelo `exportar.js` (PDF 1.4, Helvetica, paginação automática e rodapé). No sistema real, gerado no servidor (por exemplo pdf-lib).
- **Excel** em OOXML real (.xlsx), com cabeçalho, filtros, formatos numéricos e linha de total. No sistema real, gerado no servidor (por exemplo exceljs).
- Nome do arquivo: `relatorio-<id>-<data>.pdf|xlsx`.

## 5. Decisões e pontos a confirmar

1. **Ação Exportar** na matriz de permissões: proposta de ação própria, separada de Visualizar. Confirmar se o perfil Visualização Geral continua sem Exportar (hoje, sem).
2. **Quem vê RH**: nesta tela, Administrador, Coordenação de Projetos e Financeiro. O RH não está na matriz atual; ao incluí-lo, definir o módulo e as ações.
3. **Limite de linhas** por exportação (sugestão: 50.000) e se exportações grandes rodam em segundo plano.
4. **Relatório agendado** (envio por e-mail todo mês) fica para uma segunda etapa.
5. Definir quais dos relatórios da seção 3 entram primeiro, conforme os módulos de Execução e Lançamentos forem sendo construídos.

## 6. Dados de demonstração

- Quatro projetos têm dados completos nos relatórios: o ECOAR (028029/2026, real) e três fictícios (990001, 990002 e 990003/2026). A tela de Distribuição também mostra o EXEMPLO-001.
- Para simular os relatórios de distribuição, `distribuicao-demo.js` grava saídas de demonstração no navegador na primeira abertura (itens zerados, parciais e sem nenhuma saída; a última turma de cada projeto fica sem receber nada). Se a pessoa zerar ou refizer as saídas, nada é regravado por cima. O botão "Restaurar dados de demonstração" na tela de Distribuição recoloca os dados.
- No sistema real nada disso existe: as saídas vêm do banco.
