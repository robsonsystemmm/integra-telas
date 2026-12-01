# INTEGRA – Casamento de campos (PDF → banco de dados)

Base: proposta 028029/2026 (20 páginas) e Planilha de Custos da mesma proposta (12 páginas).
Situação de cada campo no modelo de dados do IMPORTACAO.md (seção 5):
**OK** = já existe · **AJUSTAR** = existe, mas precisa de mudança · **CRIAR** = não existe, será criado · **SÓ CONFERE** = lido só para conferência, não vira dado editável · **IGNORAR** = texto padrão do formulário.

Convenções: dinheiro em centavos (inteiro); datas em `date`; "texto" = `text`; toda tabela editável tem auditoria.

---

## 1. Proposta (Projeto Técnico Pedagógico)

### Identificação do proponente
| Campo no PDF | Exemplo | Destino | Tipo | Situação |
|---|---|---|---|---|
| CNPJ Proponente | 10.921.631/0001-05 | `proponentes.cnpj` (único, só dígitos) | texto 14 | OK |
| Nome Proponente | Instituto Brasil Campeão | `proponentes.nome` | texto | OK |
| Nome do Dirigente | `44731/2025` (veio um código, não um nome) | `proponentes.dirigente_bruto` | texto | **CRIAR** (guardar como veio + alerta se não parecer nome) |
| Telefone(s) de contato | (21) 98338-3454 | `proponentes.telefone` | texto | OK |
| E-mail | contato@institutobrasilcampeao.org | `proponentes.email` | texto | OK |
| Número da Proposta | 028029/2026 | `projetos.numero_proposta` (único) | texto | OK |

### 1.1 Dados da proposta
| Campo no PDF | Exemplo | Destino | Tipo | Situação |
|---|---|---|---|---|
| Tipo de Parceria (caixas Convênio / Termo de Fomento) | Termo de Fomento marcado | `projetos.tipo_parceria` | enum (convenio, termo_fomento) | **CRIAR** |
| Emenda Parlamentar | 50006001 | `projetos.emenda` | texto | OK |
| GND – caixas GND3 / GND4 | só GND3 marcado | `projetos.gnd3_marcado`, `projetos.gnd4_marcado` | boolean | **CRIAR** (confere com os valores) |
| Valor GND3 | R$ 1.959.955,90 | `projetos.gnd3_centavos` | inteiro | OK |
| Valor GND4 | R$ 0,00 | `projetos.gnd4_centavos` | inteiro | OK |
| Valor Total de Repasse | R$ 1.959.955,90 | `projetos.repasse_centavos` | inteiro | OK |

### 1.2 Responsável pela elaboração
| Campo | Exemplo | Destino | Situação |
|---|---|---|---|
| Nome | Marcelo José Rodrigues Maia | `projetos.elaborador_nome` | **AJUSTAR** (hoje é um campo só) |
| E-mail | projetos@institutobrasilcampeao.org | `projetos.elaborador_email` | **AJUSTAR** |
| Vínculo (cargo/função) | Presidente | `projetos.elaborador_cargo` | **AJUSTAR** |
| Telefone | (21) 98097-3200 | `projetos.elaborador_telefone` | **AJUSTAR** |

### 1.3 Dimensão, 1.4 Localidades
| Campo | Exemplo | Destino | Tipo | Situação |
|---|---|---|---|---|
| Dimensão (2 caixas: Educacional / Participação) | Participação marcada | `projetos.dimensoes` | array (educacional, participacao) | **AJUSTAR** (podem vir as duas) |
| UF (por extenso) | Rio de Janeiro | `projeto_localidades.uf_nome` | texto | **AJUSTAR** |
| (sigla, vem na seção 2.6/3.11 como "/RJ") | RJ | `projeto_localidades.uf` | texto 2 | OK |
| Cidade | Niterói | `projeto_localidades.cidade` | texto | OK |
| IDH | 0.837 | `projeto_localidades.idh` | numeric(4,3) | OK |
| Ano de referência do IDH | 2010 | `projeto_localidades.idh_ano` | inteiro | OK |
| Número de habitantes | 481.749 | `projeto_localidades.habitantes` | inteiro | OK |
| Ano de referência da população | 2022 | `projeto_localidades.habitantes_ano` | inteiro | OK |

### 2. Objetivos e informações globais
| Campo | Exemplo | Destino | Tipo | Situação |
|---|---|---|---|---|
| 2.1 Nome do Projeto | ECOAR Multiplicando Talentos | `projetos.nome` | texto | OK |
| 2.1 Descrição do objeto | Implementação e Desenvolvimento… | `projetos.objeto` | texto | OK |
| 2.2 Objetivo geral | (texto) | `textos_projeto` seção `objetivo_geral` | texto | OK |
| 2.2 "Estou de acordo e ciente" | marcado | `projeto_aceites` (seção, marcado) | boolean | **CRIAR** |
| 2.3 Público-alvo | Crianças, Adolescentes, Jovens, Adultos, Idosos | `projetos.publico_alvo` | array de texto | **CRIAR** |
| 2.3 Número de núcleos | 7 | `projetos.nucleos_declarados` | inteiro | **CRIAR** (só para conferir com o cadastro) |
| 2.3 Objetivos específicos (6 itens numerados) | (lista) | `textos_projeto` seção `objetivos_especificos`, uma linha por item com ordem | texto | **AJUSTAR** (precisa de coluna `ordem`) |
| 2.4 Público direto | 700 | `projetos.publico_direto` | inteiro | OK |
| 2.4 Faixa etária | 7 a 80 anos | `projetos.idade_min`, `projetos.idade_max` | inteiros | **AJUSTAR** (hoje é um texto só) |
| 2.4 Público indireto | 1400 | `projetos.publico_indireto` | inteiro | OK (confere = 2× direto) |
| 2.5 Estruturação (meses) | 2 | `projetos.meses_estruturacao` | inteiro | OK |
| 2.5 Execução (meses) | 12 | `projetos.meses_execucao` | inteiro | OK |
| 2.5 Vigência total (meses) | 14 | `projetos.meses_total` | inteiro | OK (confere = soma) |
| 2.6 Núcleos por localidade | Niterói/RJ = 1 | `projeto_localidades.qtd_nucleos` | inteiro | OK (confere com 3.11) |
| 2.7 Modalidade | Jiu-Jitsu | `modalidades.nome` | texto | OK |
| 2.7 Número de vagas | 200 | `modalidades.vagas` | inteiro | OK |
| 2.7 Total de vagas | 700 | confere com público direto | — | SÓ CONFERE |

### 3. Metodologia
| Campo | Exemplo | Destino | Situação |
|---|---|---|---|
| 3.1 Etapas da estruturação (10 caixas) | 9 marcadas, "Outros" não | `projeto_opcoes` (grupo `etapas_estruturacao`) | **CRIAR** tabela |
| 3.2 Espaços | Públicos | `projetos.tipo_espaco` | **CRIAR** |
| 3.2 Texto de implementação | (texto) | `textos_projeto` seção `implementacao` | OK |
| 3.3 Estrutura das aulas (6 caixas) | todas marcadas | `projeto_opcoes` (grupo `estrutura_aulas`) | **CRIAR** |
| 3.3 Metodologia de ensino (8 caixas) | global-funcional e crítico-emancipatório marcados | `projeto_opcoes` (grupo `metodologias`) | **CRIAR** |
| 3.3 Justificativa | (texto) | `textos_projeto` seção `metodologia_justificativa` | OK |
| 3.3 Detalhamento específico | (texto) | `textos_projeto` seção `detalhamento` | OK |
| 3.3 Frequência mínima | 70% (vem dentro do texto) | `projetos.frequencia_minima` | **CRIAR** (lida do texto por regra; se não achar, fica vazio com alerta) |
| 3.3 Avaliação e progresso | (texto) | `textos_projeto` seção `avaliacao` | OK |
| 3.4 Inscrições | (texto) + acordo | `textos_projeto` + `projeto_aceites` | OK / **CRIAR** |
| 3.5 Eventos selecionados (3 caixas) | só Abertura | `eventos.tipo` (uma linha por evento marcado) | OK |
| 3.5 Tipo de realização (2 caixas) | Por Núcleo | `eventos.realizacao` | OK |
| 3.5 Origem dos recursos (2 caixas) | Emenda | `eventos.origem_recursos` | OK |
| 3.5 Descrição do evento | (texto) | `eventos.descricao` | **CRIAR** |
| 3.5 Total de eventos | 7 (1 × 7 núcleos) | `eventos.total` | OK (confere com realização × núcleos) |
| 3.5 Justificativa | (texto) | `eventos.justificativa` | **CRIAR** |
| 3.7 Uniformes ("Haverá aquisição") | sim | `projetos.tem_uniformes` | **CRIAR** (o detalhe vem da seção 3.10) |
| 3.8 Identificação do projeto (4 caixas + origem) | Banner marcado | `projeto_opcoes` (grupo `identificacao`) + `projetos.identificacao_origem` | **CRIAR** |
| 3.9 Meios de divulgação (7 caixas + origem) | Cartazes, Faixas, Banners, Folder | `projeto_opcoes` (grupo `divulgacao`) + `projetos.divulgacao_origem` | **CRIAR** |

### 3.6 Recursos humanos (quadro de cargos)
| Campo | Exemplo | Destino | Situação |
|---|---|---|---|
| Tipo | Coordenador Geral / Professor / Monitor / Outro / Administrativo | `cargos_rh.tipo` | **CRIAR** |
| Cargo | Articulador Social | `cargos_rh.cargo` | OK |
| Atuação | Turma | `cargos_rh.atuacao` | OK |
| Carga horária | 44 h/sem | `cargos_rh.carga_horaria_semanal` (inteiro, horas) | OK |
| Quantidade | 7 | `cargos_rh.quantidade` | OK |
| Justificativa | (vazia) | `cargos_rh.justificativa` | **CRIAR** |
| Tipo de pagamento | Mensal | `cargos_rh.tipo_pagamento` | **CRIAR** |
| Qtde diárias | – | `cargos_rh.qtd_diarias` | **CRIAR** |
| Qtde meses | 12 | `cargos_rh.qtd_meses` | OK |
| Qtde partidas | – | `cargos_rh.qtd_partidas` | **CRIAR** |
| Forma de contratação | Contratado | `cargos_rh.forma_contratacao` | OK |
| (ligação com os itens da planilha: remuneração, encargos, ticket) | itens 1 e 2, 15… | `cargo_itens` (cargo, item, papel) | **CRIAR** tabela (um cargo liga a 2 ou 3 itens) |

### 3.6 Serviços contratados
| Campo | Exemplo | Destino | Situação |
|---|---|---|---|
| Serviço | Locação de Veículo | `servicos_projeto.nome` | **CRIAR** tabela |
| Descrição / memória de cálculo | (texto longo) | `servicos_projeto.descricao` | **CRIAR** |
| Quantidade | 1 | `servicos_projeto.quantidade` | **CRIAR** |
| Tipo de pagamento | Meses / Diária | `servicos_projeto.tipo_pagamento` | **CRIAR** |
| Qtde diárias / meses / partidas | 7 / 12 / – | `servicos_projeto.qtd_diarias`, `qtd_meses`, `qtd_partidas` | **CRIAR** |
| Justificativa | (texto) | `servicos_projeto.justificativa` | **CRIAR** |
| (ligação com o item da planilha) | Sonorização → item 59 | `servicos_projeto.orcamento_item_id` | **CRIAR** |

### 3.10 Materiais fornecidos
| Campo | Exemplo | Destino | Situação |
|---|---|---|---|
| Modalidade (pode ser "Todas as Modalidades", "Futebol de campo/ FUNCIONAL", "Funcional / Futebol") | | `material_modalidades` (material, modalidade) | **CRIAR** tabela; precisa de lista de apelidos ("Futebol de campo" = "Futebol") |
| Material (nome + `[ID: n]` + finalidade, dimensões, material) | `[ID: 220] Tatame…` | `materiais_projeto.nome` (CAIXA ALTA do PDF), `materiais_projeto.catalogo_id` e `materiais_projeto.descricao_tecnica` | **AJUSTAR** (separar ID e descrição) |
| Classificação do material | Nenhum | `materiais_projeto.classificacao` | OK |
| Aquisição/Locação | Aquisição | `materiais_projeto.aquisicao_locacao` | OK |
| Descrição / memória de cálculo | 50 unidades x 7 núcleos = 350 | `materiais_projeto.memoria_calculo` | **CRIAR** |
| Justificativa | (vazia na maioria) | `materiais_projeto.justificativa` | **CRIAR** |
| (ligação com o item da planilha) | pelo ID do catálogo | `materiais_projeto.orcamento_item_id` | OK |

### 3.11 Núcleos e 3.12 Turmas
| Campo | Exemplo | Destino | Situação |
|---|---|---|---|
| Núcleo – ID | 1 a 7 (na tela vêm de 7 a 1) | `nucleos.numero` | OK |
| Núcleo – Localidade | RIO DE JANEIRO/RJ | `nucleos.localidade_id` (liga a `projeto_localidades`; compara sem acento e sem maiúscula) | OK |
| Quantidade de turmas | 4 | `nucleos.qtd_turmas` | **CRIAR** (confere com a soma das turmas da 3.12) |
| Turma – núcleo (ID – nome) | 3 - Niterói/RJ | `turmas.nucleo_id` | OK |
| Modalidade | Futebol | `turmas.modalidade_id` | OK |
| Dias da semana | Segunda-feira, Quarta-feira | `turmas.dias_semana` (array) | OK |
| Beneficiários | 100 | `turmas.beneficiarios` | OK |
| Turmas | 4 | `turmas.qtd_turmas` | OK |
| Aulas/semana | 2 | `turmas.aulas_semana` | OK |
| Carga horária (h/a) | 02:00 | `turmas.carga_horaria_min` (120) | **AJUSTAR** (guardar em minutos) |
| Subtotal | 16:00 | `turmas.subtotal_min` (960) | **CRIAR** (confere = turmas × aulas × carga) |
| Total carga horária | 112:00 h/sem | `projetos.carga_total_semanal_min` | **CRIAR** (confere = soma dos subtotais) |

### 4. Considerações finais
| Campo | Destino | Situação |
|---|---|---|
| 4.1 Acompanhamento e monitoramento (10 itens) | `textos_projeto` seção `acompanhamento` | OK |
| 4.2 Considerações finais | `textos_projeto` seção `consideracoes` | OK |
| "Estou de acordo e ciente" em 4.1, 4.2, 4.3 | `projeto_aceites` | **CRIAR** |
| 4.3 Declaração de integridade (texto padrão) | só o aceite | **CRIAR** (aceite) |
| Assinatura: CNPJ + "Responsável Legal pela Proposta" | confere com o CNPJ do proponente | SÓ CONFERE |
| Textos explicativos de GND, dimensões, "No mínimo 6 meses" etc. | – | IGNORAR (mas viram regras, ver seção 4) |

---

## 2. Planilha de Custos

### Cabeçalho e rodapé
| Campo | Exemplo | Destino | Situação |
|---|---|---|---|
| Número da proposta | 028029/2026 | confere com a proposta | SÓ CONFERE |
| CNPJ | 10.921.631/0001-05 | confere com a proposta | SÓ CONFERE |
| Nome do proponente | Instituto Brasil Campeão | confere com a proposta | SÓ CONFERE |
| Data da planilha | 16/06/2026 | `projetos.planilha_data` | **CRIAR** |
| Total (soma dos itens) | R$ 1.959.955,90 | `projetos.planilha_total_centavos` | **CRIAR** (confere com a soma real) |
| Valor total da emenda | R$ 1.959.955,90 | `projetos.planilha_emenda_centavos` | **CRIAR** (confere com repasse) |
| Total gasto / Sobra | R$ 1.959.955,90 / R$ 0,00 | `projetos.planilha_gasto_centavos`, `planilha_sobra_centavos` | **CRIAR** |

### Itens (66 no exemplo)
| Campo | Exemplo | Destino | Situação |
|---|---|---|---|
| Nº | 14 | `orcamento_itens.numero` | OK |
| Tipo | Recursos Humanos, Tributo, Serviços, Identidades/Divulgações, Material Esportivo com Cotação, Eventos… | `orcamento_itens.tipo` | OK |
| Item | Professor — Encargos | `orcamento_itens.nome` | OK |
| QTD | 7 | `orcamento_itens.quantidade` | OK |
| QTD período (ex.: 12 meses) | 12 / meses | `orcamento_itens.periodo_qtd`, `periodo_unidade` | OK |
| Total (ex.: 84 meses) | 84 | `orcamento_itens.total_unidades` | **CRIAR** (confere = QTD × período) |
| Frequência | meses / diárias / `---` | `orcamento_itens.frequencia` | **CRIAR** |
| Carga horária | 20 h/sem | `orcamento_itens.carga_horaria` | **CRIAR** |
| Descrição | (texto) | `orcamento_itens.descricao` | OK |
| Memória de cálculo | (texto) | `orcamento_itens.memoria_calculo` | OK |
| Justificativa | (texto) | `orcamento_itens.justificativa` | OK |
| ID do catálogo (nos Materiais e Uniformes, dentro do texto) | `[ID: 220]` | `orcamento_itens.catalogo_id` | OK |
| Cotação escolhida – unitário e total | 1.428,30 / 119.977,20 | `orcamento_itens.unitario_centavos`, `total_centavos` | OK |
| Cotação 1, 2, 3 – empresa | INSTITUTO CRESCER COM META | `fornecedores.nome` + `cotacoes.fornecedor_id` | OK |
| Cotação – CNPJ | 05.515.363/0001-83 | `fornecedores.cnpj` | OK |
| Cotação – unitário e total | 1.428,30 / 119.977,20 | `cotacoes.unitario_centavos`, `total_centavos` | OK |
| (qual cotação foi a escolhida) | a de menor valor | `cotacoes.escolhida` | OK |
| Benefício (ticket transporte): valor unitário, quantitativo, dias, total | 4,24 / 1.848 / 264 / 7.835,52 | `orcamento_beneficios` (item, unitario, quantitativo, dias, total) | **CRIAR** tabela (`dias` pode vir "N/A": guardar o texto original e deixar o número vazio) |

---

## 3. Resumo do que muda no modelo de dados

**Colunas novas ou alteradas**
- `proponentes`: `dirigente_bruto`.
- `projetos`: `tipo_parceria`, `gnd3_marcado`, `gnd4_marcado`, `dimensoes` (array), `elaborador_nome/email/cargo/telefone` (4 colunas no lugar de 1), `publico_alvo` (array), `nucleos_declarados`, `idade_min`, `idade_max`, `tipo_espaco`, `frequencia_minima`, `tem_uniformes`, `identificacao_origem`, `divulgacao_origem`, `carga_total_semanal_min`, `planilha_data`, `planilha_total_centavos`, `planilha_emenda_centavos`, `planilha_gasto_centavos`, `planilha_sobra_centavos`.
- `projeto_localidades`: `uf_nome` (a proposta traz o estado por extenso na 1.4 e a sigla nas outras seções).
- `nucleos`: `qtd_turmas`.
- `turmas`: carga horária em minutos, `subtotal_min`.
- `eventos`: `descricao`, `justificativa`.
- `cargos_rh`: `tipo`, `justificativa`, `tipo_pagamento`, `qtd_diarias`, `qtd_partidas`.
- `materiais_projeto`: `catalogo_id`, `descricao_tecnica`, `memoria_calculo`, `justificativa`.
- `orcamento_itens`: `total_unidades`, `frequencia`, `carga_horaria`.
- `textos_projeto`: `ordem` (para listas como os objetivos específicos).

**Tabelas novas**
- `projeto_opcoes` (projeto, grupo, opção, marcada): guarda todas as caixas de marcação (etapas, estrutura das aulas, metodologias, identificação, divulgação). Evita dezenas de colunas e aceita opção nova sem mudar o banco.
- `projeto_aceites` (projeto, seção, marcado): os "Estou de acordo e ciente".
- `servicos_projeto`: serviços contratados da seção 3.6.
- `cargo_itens` (cargo, item, papel): liga cada cargo aos itens de remuneração, encargos e ticket.
- `material_modalidades` (material, modalidade): um material pode servir a várias modalidades.
- `orcamento_beneficios`: ticket transporte por item.

**Campos do PDF sem destino próprio (só conferência ou ignorados):** público indireto (calculado), total de vagas, assinatura/CNPJ do responsável, cabeçalho da planilha (repete a proposta), textos de ajuda do formulário.

---

## 4. Regras de leitura que o casamento exige

1. **Caixas de marcação são imagens, não texto.** O estado se lê pela imagem: no exemplo existem duas imagens diferentes, uma para marcada e outra para desmarcada. Conferido no exemplo: Termo de Fomento, GND3, Evento de Abertura e Por Núcleo marcados, batendo com os valores e com o total de 7 eventos. O leitor usa a imagem de "marcada" como referência e, se aparecer uma terceira imagem, para e avisa o operador em vez de adivinhar.
2. **Ligação entre os dois arquivos:** número da proposta + CNPJ do proponente. Ligação entre material (3.10) e item da planilha: ID do catálogo `[ID: n]`; sem ID (serviços), pelo nome normalizado; o que não casar vai para o operador resolver.
3. **Nomes de modalidade** aparecem de formas diferentes ("Futebol de campo", "Futebol", "FUNCIONAL", "Todas as Modalidades"). Há uma tabela de apelidos; "Todas as Modalidades" vira todas as modalidades do projeto.
4. **Localidade:** comparar sem acento nem maiúsculas ("RIO DE JANEIRO/RJ" na 2.6 e "Rio de Janeiro" na 1.4). O estado vem por extenso na 1.4 e como sigla nas demais seções.
5. **Textos longos que o próprio PDF corta** (ex.: Assessoria de Comunicação termina em "principais ferramentas de co"): a planilha traz a descrição do item, então vale a da planilha quando a da proposta estiver cortada, com alerta ao operador.
6. **Colunas da planilha** são lidas por posição (as células de CNPJ e empresa quebram em 3 linhas) e remontadas por coluna, nunca por linha de texto corrida.

## 5. Conferências novas que o casamento pede (somam-se às da seção 4 do IMPORTACAO.md)

Erros (bloqueiam a confirmação):
- Soma da carga horária das turmas (3.12) = total informado (112 h/sem); subtotal de cada turma = turmas × aulas × carga.
- Soma de `qtd_turmas` dos núcleos (3.11) = soma das turmas da 3.12 (4 × 7 = 28).
- GND marcado = valor maior que zero (GND3 marcado com valor; GND4 desmarcado com R$ 0,00).
- Eventos: total = realização × núcleos (7 = 1 × 7).
- Planilha: total da planilha, valor da emenda e total gasto iguais entre si; sobra = 0 quando total = emenda.
- Todo material da 3.10 com ID de catálogo tem item na planilha, e todo item de Material Esportivo/Uniformes aparece na 3.10.

Alertas (o operador decide):
- Termo de Fomento: estruturação com mais de 2 meses (Portaria MESP 64/2025); execução com menos de 6 meses.
- Faixa etária mínima abaixo de 6 anos.
- "Nome do Dirigente" com cara de código (caso do exemplo: `44731/2025`).
- Professor: 16 h de aula + 4 h de planejamento (texto 3.3) = carga do cargo (20 h/sem). No exemplo bate.
- CNPJ de fornecedor com dígito verificador inválido, ou o mesmo fornecedor com finais diferentes. No exemplo (3 dos 32 CNPJs lidos): **Instituto Crescer Com Meta** aparece com final 0183 nos itens 1, 2 e 5 a 14, e com 0111 nos itens 3 e 4 (o 0111 é inválido); **Jerryx** com 0134 nos itens 52, 53, 57, 64 e 65 e com 0131 no item 59 (o 0131 é inválido); **New Graph (11.961.191/0001-08)** é inválido nos itens 60 a 63. Os outros 29 CNPJs, incluindo o do proponente, são válidos. Conferido célula a célula nas tabelas do PDF.
- Marcação duvidosa (imagem de caixa desconhecida).

## 6. Pendências

1. Aprovar as colunas e tabelas novas da seção 3.
2. Confirmar se o operador deve poder corrigir um dado na revisão antes de gravar (hoje: sim, o dado original fica guardado intacto como "retrato original").
3. Conferir com um segundo exemplo de proposta (outro número, outra modalidade, com Convênio e GND4 marcado) para validar as regras de leitura de caixas e de modalidades.
