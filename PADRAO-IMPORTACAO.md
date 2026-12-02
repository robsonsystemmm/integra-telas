# INTEGRA – Padrão de importação de projetos (Excel e PDF)

Objetivo: um padrão único entre o cadastro do projeto e os arquivos importados. Os dois formatos (planilha Excel no modelo do INTEGRA e os dois PDFs do Transferegov) carregam **os mesmos campos** e passam pelo mesmo caminho: leitura → conferências automáticas → revisão pelo operador → gravação → edição conforme a matriz de permissões.

## 1. Formatos aceitos

| Formato | Quando usar | Regras |
|---|---|---|
| **Excel (.xlsx) no modelo do INTEGRA** | Padrão recomendado; também serve para projetos que não vieram do Transferegov | 1 arquivo por proposta, até 20 MB, abas e colunas do modelo sem alteração |
| **2 PDFs do Transferegov** | Quando se tem o Projeto Técnico Pedagógico e a Planilha de Custos | Sempre os dois, da mesma proposta (mesmo número e CNPJ), até 20 MB cada |

Não aceitos: .xls, .xlsm (macros), .xlsb, .csv, PDFs escaneados (imagem). Fórmulas não são lidas: vale o valor da célula.

## 2. Modelos visíveis para quem importa

- Na tela **Importar projeto** há a caixa "Modelos para importação" com: modelo em branco, modelo preenchido (proposta 028029/2026) e o resumo do que tem em cada aba.
- Arquivos no repositório: `modelos/modelo-importacao-projeto.xlsx` e `modelos/modelo-importacao-projeto-exemplo.xlsx`.
- Gerados por `modelos/gerar_modelo.py` a partir de uma única definição de campos; quando o padrão mudar, muda-se o script e os dois modelos são regenerados (versão do modelo na aba LEIA-ME).

## 3. Estrutura do modelo Excel (14 abas)

| Aba | Conteúdo | Formato da aba | Vira |
|---|---|---|---|
| LEIA-ME | Passo a passo e regras | texto | — |
| Proposta | 28 campos: proposta, GND, repasse, público, vigência, proponente, elaborador | chave/valor | Projeto |
| Textos | 15 textos longos (objetivos, metodologia…) | chave/valor | Projeto |
| Localidades | cidade, UF, IDH, população, núcleos | tabela | Projeto |
| Modalidades | modalidade, vagas | tabela | Projeto |
| Núcleos | nº, localidade, turmas | tabela | Projeto |
| Turmas | núcleo, modalidade, dias, beneficiários, turmas, aulas/semana, minutos/aula | tabela | Projeto |
| Orçamento | itens da planilha de custos (66 no exemplo) | tabela | Financeiro |
| Cotações | cotações por item | tabela | Financeiro |
| RH | quadro de cargos previsto, com os itens do orçamento de cada cargo | tabela | RH |
| Opções | caixas marcadas do formulário | tabela | Projeto |
| Eventos | tipos de evento, realização, origem, total | tabela | Projeto |
| Conferência | fórmulas que repetem as conferências do sistema | fórmulas | ignorada |
| Dicionário | tipo, obrigatório, origem no PDF e destino no banco de cada campo | consulta | ignorada |

**Convenções de leitura**
- Aba `chave/valor`: colunas Campo, Valor, Chave técnica (coluna C), Como preencher. O importador lê pela chave técnica.
- Aba em tabela: linha 3 = chave técnica (não mexer), linha 4 = título (azul = obrigatório, cinza = opcional), dados a partir da linha 5.
- Dinheiro em reais com 2 casas, sem "R$" (o sistema grava em centavos). Datas dd/mm/aaaa. Listas com vários valores separadas por `;`. Sim/Não nas caixas de seleção.
- Listas fechadas (tipo de parceria, tipo do item, Sim/Não, realização do evento) com validação na célula.
- Ligações entre abas: `Cotações.item_n` → `Orçamento.n`; `Turmas.nucleo` → `Núcleos.nucleo`; `Turmas.modalidade` → `Modalidades.modalidade`; `RH.itens` e `RH.tickets` → `Orçamento.n`.

## 4. Mapa PDF ↔ Excel ↔ banco

O dicionário completo (cada chave com tipo, obrigatório, seção do PDF e coluna de destino) está na aba **Dicionário** do modelo. O detalhamento do casamento do PDF está em `CAMPOS.md`. A correspondência por bloco:

| Bloco do PDF | Aba do Excel | Destino no banco |
|---|---|---|
| Proponente, 1.1, 1.2, 2.1–2.5 | Proposta | `proponentes`, `projetos` |
| 2.2, 2.3, 3.1–3.5, 3.8, 3.9, 4.1, 4.2 | Textos | `projeto_textos` |
| 1.4 Localidades | Localidades | `projeto_localidades` |
| 2.7 Modalidades | Modalidades | `projeto_modalidades` |
| 3.11 Núcleos / 3.12 Turmas | Núcleos / Turmas | `nucleos` / `turmas` |
| Planilha de Custos (itens) | Orçamento | `orcamento_itens` |
| Planilha de Custos (cotações) | Cotações | `cotacoes` |
| 3.6 Recursos humanos + itens de RH | RH | `cargos_rh`, `cargo_itens` |
| Caixas de seleção | Opções, Eventos | `projeto_opcoes`, `projeto_eventos` |

## 5. Conferências (iguais nos dois formatos)

Erros (bloqueiam a confirmação): soma dos itens = repasse; repasse = GND3 + GND4; quantidade total × unitário = total de cada item; vagas das modalidades = público direto = beneficiários das turmas; núcleos declarados = cadastrados; turmas dos núcleos = turmas cadastradas; execução ≥ 6 meses; números de item não repetidos; objetivo geral e específicos preenchidos; abas e colunas obrigatórias presentes.

Alertas (o operador decide e pode corrigir na revisão): CNPJ inválido; nome do dirigente que parece código; ticket em item de outro cargo; item com período "N/A" mas quantidade em dias; ticket abaixo do mínimo; empresa em recuperação judicial.

A aba Conferência do Excel permite ao preenchedor ver os erros **antes** de enviar.

## 6. Mensagens da tela de upload

Já listadas na tela `projeto-importar.html`: arquivo não é PDF/.xlsx, .xls ou .xlsm, acima de 20 MB, dois arquivos iguais, propostas diferentes, proposta já importada, aba ou coluna ausente (com o nome da aba), campo obrigatório vazio (com aba e linha), valor fora do padrão (com aba, linha e exemplo de como digitar), formato não reconhecido.

## 7. Versão e mudanças do padrão

- O modelo carrega a versão do padrão na aba LEIA-ME; o importador recusa versão antiga com mensagem pedindo para baixar o modelo atual.
- Campo novo no padrão: entra primeiro em `CAMPOS.md` e no script do modelo, depois no importador. Campo novo opcional não quebra arquivos antigos.
- Todo arquivo importado fica guardado em área privada (Storage), com quem enviou e quando, junto com o registro de auditoria (5 anos).

## 9. Modelo de aceitação dos PDFs

Para os PDFs vale um modelo próprio, equivalente ao modelo Excel: o que torna um PDF "aceito" antes de qualquer leitura.

- **Documento visível:** `modelos/modelo-aceitacao-pdf.pdf` (4 páginas): resultados possíveis, regras gerais, critérios do Projeto Técnico Pedagógico e da Planilha de Custos, conferência entre os dois arquivos, exemplo da proposta 028029/2026 e a folha **Registro de aceitação** (proposta, CNPJ, arquivos, operador, conferência e assinatura). Disponível para baixar na tela Importar projeto.
- **Regras em formato de máquina:** `modelos/aceitacao-pdf.json` (versão 1.0). É a fonte única das regras; o PDF do modelo e o verificador leem dele.
- **Verificador de referência:** `modelos/verificar_pdf.py <projeto.pdf> <planilha.pdf>` implementa as regras (primeira etapa do importador). Resultado: ACEITO, ACEITO COM ALERTAS ou RECUSADO.

| Resultado | Quando | Efeito |
|---|---|---|
| ACEITO | todas as verificações passam | segue para leitura e revisão |
| ACEITO COM ALERTAS | passa nas obrigatórias; algo a olhar (ex.: emenda − gasto ≠ sobra) | segue para a revisão |
| RECUSADO | qualquer verificação obrigatória falha | nada é lido nem gravado; mensagem por falha |

**Critérios do Projeto Técnico Pedagógico:** 12 a 60 páginas; texto legível em todas (não escaneado); primeira página "PROJETO TÉCNICO PEDAGÓGICO"; campos CNPJ Proponente, Nome Proponente e Número da Proposta; as 26 seções numeradas (1.1 a 4.3); última página com a declaração de integridade; número da proposta no formato 000000/0000; CNPJ com dígitos válidos.

**Critérios da Planilha de Custos:** 3 a 80 páginas; texto legível; cabeçalho com PROPOSTA, CNPJ, NOME e DATA; colunas TIPO, ITEM, QTD, TOTAL, FREQUÊNCIA, COTAÇÃO 1 e COTAÇÃO ESCOLHIDA; itens numerados em sequência sem salto nem repetição; linhas de fechamento (valor da emenda, total gasto, sobra). Alerta (não recusa) quando emenda − gasto ≠ sobra.

**Entre os dois arquivos:** mesmo número de proposta e mesmo CNPJ; proposta ainda não importada.

**Testado com os PDFs de exemplo:** os dois da proposta 028029/2026 são ACEITOS (19 verificações OK, 66 itens em sequência); arquivos na ordem trocada, o mesmo arquivo nos dois campos e arquivo que não é PDF são RECUSADOS, com mensagens específicas. Ainda não testado com PDFs de outras propostas: quando chegarem, validar se os critérios (especialmente o intervalo de páginas) não ficam apertados.

**Manutenção:** mudou o layout do Transferegov → atualizar `aceitacao-pdf.json`, regenerar o PDF com `modelos/gerar_modelo_aceitacao.py` e subir a versão.

## 10. Pontos a confirmar

1. Quem pode baixar os modelos: qualquer pessoa com permissão de importação (proposta) ou todos os usuários ativos?
2. Se a importação por Excel deve ser permitida para projetos que **não** têm PDF do Transferegov (criação "do zero" pela planilha).
3. Se queremos o campo "versão do modelo" já na primeira versão (recomendado).
