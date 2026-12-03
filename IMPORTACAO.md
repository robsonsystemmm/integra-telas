# INTEGRA: importação de projetos por PDF

Mudança de concepção de 01/12/2026. O INTEGRA **não tem cadastro manual** de projeto nem de financeiro. Cada projeto entra por **importação de dois PDFs**, e só depois os dados são editados no sistema, conforme a matriz de permissões.

## 1. Os dois arquivos

Sempre no mesmo formato e sempre juntos (confirmado em 01/12/2026). Os dois são gerados por sistema, com texto selecionável: **não precisam de OCR**.

| Arquivo | Conteúdo | Destino |
|---|---|---|
| Projeto Técnico Pedagógico (cerca de 20 págs.) | Proponente, proposta, localidades, objetivos, público, vigência, núcleos, modalidades, turmas, eventos, materiais, quadro de cargos | Projetos (e RH) |
| Planilha de cotações (cerca de 12 págs.) | Itens do orçamento, memória de cálculo, até 3 cotações por item, fornecedores com CNPJ, total | Financeiro (e custo do RH) |

**Chave de ligação:** número da proposta + CNPJ do proponente (nos exemplos, 028029/2026 e 10.921.631/0001-05). Se não baterem nos dois arquivos, a importação é recusada.

**RH:** os documentos não trazem pessoas. O RH importado é o **quadro de cargos previsto** (cargo, quantidade, carga horária, meses, remuneração-base, encargos e ticket). Pessoas reais ficam para uma etapa futura.

## 2. Fluxo

1. **Enviar:** a pessoa seleciona os dois PDFs. O envio vai direto ao Storage privado por URL assinada. O sistema guarda o hash de cada arquivo.
2. **Ler:** o servidor extrai o conteúdo por regras (o layout é fixo) e monta um conjunto de dados temporário.
3. **Conferir:** rodam as conferências automáticas (seção 4). Cada alerta aponta o campo e a página de origem.
4. **Revisar:** tela com abas Projeto, Financeiro e RH. A pessoa corrige o que for preciso ou aceita os alertas com justificativa.
5. **Confirmar:** os dados são gravados em uma única transação, no estado "ativo". Nada é gravado nas tabelas definitivas antes disso.
6. **Editar depois:** cada alteração segue a matriz de permissões e vai para a auditoria com valor antigo e novo.

Estados da importação: `enviado` → `lendo` → `em revisão` → `confirmado`; ou `descartado`; ou `falhou` (com o motivo).

O conjunto lido na etapa 2 fica guardado, sem alteração, junto da importação. Ele é o "retrato original" para comparar com o que foi editado depois.

## 3. Regras de leitura

- **Extração por posição na página**, não por texto corrido: as tabelas largas quebram nomes e CNPJs em várias linhas, e o sistema deve juntá-las.
- Parser por regras, sem IA, por ser previsível, gratuito e auditável. A confiança vem das conferências da seção 4.
- Quando o mesmo texto aparece truncado em um arquivo e completo no outro (ex.: Assessoria de Comunicação), vale o mais completo.
- Itens de Material Esportivo e Uniformes vêm **sem cotações** (usam preço de referência do catálogo, com `[ID: n]`). Isso é normal e não gera alerta.
- Campos suspeitos viram alerta, não erro. Exemplo: "Nome do Dirigente" veio como `44731/2025`.

## 4. Conferências automáticas

Bloqueiam a confirmação (erro): 

| Conferência | Exemplo nos arquivos de teste |
|---|---|
| Proposta e CNPJ iguais nos dois arquivos | 028029/2026 e 10.921.631/0001-05 |
| Soma dos itens = valor total do repasse | R$ 1.959.955,90 e sobra 0,00 |
| Valor do repasse = GND3 + GND4 | 1.959.955,90 + 0,00 |
| Quantidade × valor unitário = total, em cada item | 66 itens |
| Vagas: soma das modalidades = público direto = soma dos beneficiários das turmas | 200 + 300 + 200 = 700 = 7 × 100 |
| Quantidade de núcleos: seção 2.6 = cadastro de núcleos | 7 |
| Vigência total = estruturação + execução | 2 + 12 = 14 |

Geram alerta (a pessoa decide):

| Conferência | Observação |
|---|---|
| Cotação escolhida é a menor das três | Nos exemplos, sempre é |
| Público indireto = 2 × público direto | 1.400 = 2 × 700 |
| Total de cargos × 2 camisetas = camisetas da equipe | 26 × 2 = 52 |
| Quantidade do cargo no projeto = quantidade no orçamento | Ex.: 7 professores |
| CNPJ de fornecedor com dígitos verificadores inválidos | Juntar as linhas quebradas antes de validar |
| Rótulos divergentes do mesmo benefício | O ticket de R$ 4,51 aparece como "Articulador Social" e como "Auxiliar Operacional" |
| Cálculo com "N/A" onde há valor | O benefício dentro do item 14 (encargos do Professor) diz "dias: N/A", mas o item 17 (ticket do Professor) calcula com 264 dias |
| Descrição incompatível com a modalidade | Bolsa "para arcos de ginástica rítmica" em futebol/funcional |

## 5. Modelo de dados (resumo)

> O casamento campo a campo (PDF → tabela e coluna) está em **CAMPOS.md**. Ele acrescenta ao resumo abaixo as tabelas `projeto_opcoes`, `projeto_aceites`, `servicos_projeto`, `cargo_itens`, `material_modalidades` e `orcamento_beneficios`, além de colunas novas em `projetos`, `nucleos`, `turmas`, `eventos`, `cargos_rh`, `materiais_projeto` e `orcamento_itens`.

Uma única tabela de projetos, que o Financeiro também usa (resolve a limitação do protótipo QGD, que tinha cadastro próprio).

| Tabela | Principais campos |
|---|---|
| `importacoes` | número da proposta, CNPJ, estado, caminho e hash dos 2 PDFs, quem enviou e quando, quem confirmou e quando, dados lidos (originais), alertas |
| `proponentes` | CNPJ, nome, telefone, e-mail |
| `projetos` | número da proposta (único), proponente, nome, objeto, tipo de parceria, emenda, GND3, GND4, repasse, dimensão, objetivos, público direto e indireto, faixa etária, meses de estruturação, de execução e total, responsável pela elaboração, data da planilha, importação de origem |
| `projeto_localidades` | UF, cidade, IDH e ano, habitantes e ano, quantidade de núcleos |
| `modalidades` | projeto, nome, vagas |
| `nucleos` | projeto, número, localidade |
| `turmas` | núcleo, modalidade, dias da semana, beneficiários, quantidade de turmas, aulas por semana, carga horária |
| `eventos` | projeto, tipo (abertura/encerramento), realização (por projeto/por núcleo), origem dos recursos, total |
| `cargos_rh` | projeto, cargo, atuação, carga horária semanal, quantidade, meses, forma de contratação, ligação com os itens de remuneração e encargos |
| `orcamento_itens` | projeto, número, tipo, item, descrição, memória de cálculo, justificativa, quantidade, período, unidade, ID do catálogo, valor unitário e total escolhidos |
| `cotacoes` | item, ordem (1 a 3), fornecedor, valor unitário e total, escolhida (sim/não) |
| `fornecedores` | CNPJ, nome |
| `materiais_projeto` | projeto, modalidades, material, classificação, aquisição ou locação, ligação com o item do orçamento |
| `textos_projeto` | projeto, seção (metodologia, monitoramento etc.), conteúdo |

Regras:
- O dinheiro mora só em `orcamento_itens`. `cargos_rh` e `materiais_projeto` apontam para os itens, sem repetir valores.
- Valores monetários em centavos (inteiro) ou `numeric`, nunca ponto flutuante.
- Toda tabela editável grava auditoria (quem, quando, valor antigo e novo).
- RLS fechado; a checagem de permissão acontece no servidor.

## 6. Permissões

**Nova linha na matriz**, no módulo Projetos: **Importação de projetos**, de alcance "sistema todo" (sem "meus projetos"), com as ações:
- **Visualizar:** ver a lista de importações e seus alertas.
- **Criar:** enviar os PDFs, revisar e confirmar.
- **Excluir:** descartar uma importação ainda não confirmada.

Por que linha própria: importar grava Projetos **e** Financeiro de uma vez. Pelas regras atuais, quem cria projeto (Coordenação) só consulta o financeiro, e quem edita o financeiro (Financeiro) só consulta projetos. Ninguém conseguiria importar sem uma permissão específica.

Padrão sugerido por perfil (a confirmar):

| Perfil | Importação de projetos |
|---|---|
| Administrador do Sistema | Visualizar |
| Gestor de Acessos | Sem acesso |
| Coordenação de Projetos | Visualizar, Criar, Excluir |
| Equipe de Projetos | Sem acesso |
| Financeiro | Visualizar |
| Visualização Geral | Definido ao atribuir |

**Quem edita o quê depois da importação**, com as linhas que já existem:

| Dado importado | Linha da matriz |
|---|---|
| Proponente, proposta, objetivos, público, vigência | Projetos: Cadastro do projeto |
| Núcleos, turmas, modalidades, eventos, materiais, cargos de RH | Projetos: Estruturação |
| Itens do orçamento e cotações | Financeiro: Orçamento (rubricas) |

Um projeto recém-importado **não tem equipe**: só quem tem acesso a "Todos os projetos" o vê, e só essa pessoa atribui a equipe (Responsável/Equipe), como já definido.

## 7. Telas

Novas:
- **Importar projeto:** envio dos 2 PDFs, com estado de cada arquivo.
- **Revisão da importação:** abas Projeto, Financeiro e RH; alertas com a página de origem; botões Confirmar e Descartar.
- **Importações:** histórico (arquivo, proposta, quem enviou, estado, alertas).

Alteradas: o menu Projetos ganha "Importar projeto" e "Importações"; as telas de formulário de cadastro de projeto e de lançamento financeiro viram **edição** de dados já importados.

## 8. Duplicidade e reimportação

- Mesmo número de proposta já confirmado: a importação é **bloqueada** como duplicada, mostrando o projeto existente.
- Mesmos arquivos (mesmo hash): recusados.
- Versão corrigida do mesmo projeto: nunca sobrescreve em silêncio. Fica para uma etapa posterior, com tela de diferenças campo a campo, e só escolhe sobrescrever quem tiver permissão de edição. **Decisão pendente.**

## 9. Segurança e LGPD

- PDFs em bucket privado, acesso por URL assinada de curta duração; só tipo PDF e limite de tamanho.
- Os arquivos são **dados não confiáveis**: todo texto lido é escapado ao exibir; nada do PDF é executado.
- Os exemplos não trazem dados de beneficiários. Trazem nome, e-mail e telefone do responsável pela elaboração e CNPJs de fornecedores. Tratar como dados pessoais comuns.
- Registrar na auditoria: envio, leitura, confirmação, descarte e cada edição posterior.

## 10. Testes

Os dois PDFs de exemplo viram **arquivos de teste fixos**. O resultado esperado da leitura é: 66 itens, total R$ 1.959.955,90, 7 núcleos, 28 turmas, 3 modalidades, 700 vagas, 26 profissionais. Mais testes com PDFs adulterados (total errado, proposta diferente entre os arquivos, arquivo que não é PDF).

## 11. Pendências

- Confirmar o padrão de permissões da seção 6 e se "confirmar" precisa de uma pessoa diferente da que enviou.
- Definir a regra de reimportação (seção 8).
- Limites de tempo e tamanho do processamento no plano escolhido da Vercel; se não couber, o processamento passa para uma tarefa em segundo plano com o estado visível na tela.
- Importar dado financeiro real só depois do 2FA (ver `STACK.md`).

## 12. Distribuição de itens (materiais, uniformes, serviços e divulgação)

Depois da importação, cada item desses quatro grupos pode ser distribuído: o operador retira uma quantidade do item e a direciona para **uma cidade, um núcleo e uma turma**. A quantidade distribuída sai do saldo do item.

**Regras**
- A distribuição é sempre feita **dentro de um projeto**: a tela começa pela escolha do projeto, e itens, núcleos, cidades e turmas mostrados são só os dele. Cada projeto tem seus próprios saldos e histórico, e trocar de projeto nunca mistura as saídas. O endereço guarda o projeto escolhido (`?projeto=`), o que permite abrir direto no projeto certo a partir da lista de projetos.
- A lista de projetos oferecida segue a permissão da pessoa ("Meus projetos" mostra só aqueles em que ela está na equipe; "Todos os projetos" mostra todos). Com muitos projetos, o seletor passa a ter busca por número, nome e proponente.
- Saldo do item = quantidade total do item − soma das quantidades distribuídas. O saldo nunca fica negativo: o sistema recusa uma quantidade maior que o saldo.
- O valor em reais do item não muda; só a quantidade disponível.
- Escolha em cascata: cidade, depois núcleo daquela cidade, depois turma daquele núcleo. Também existe "todas as turmas do núcleo (dividir igualmente)", que cria uma saída por turma e passa a sobra para as primeiras turmas.
- Remover uma saída devolve a quantidade ao saldo.
- A quantidade distribuível é a "quantidade total" do item: unidades nos materiais, uniformes e divulgação; meses ou diárias nos serviços (ex.: 7 diárias de sonorização, uma por núcleo).
- Item com saldo zero fica com o botão "Distribuir" desativado.
- **Total do item nunca abaixo do distribuído.** Depois que há saída registrada, a quantidade total do item (na revisão, na reimportação ou em qualquer edição) não pode ficar menor que a soma já distribuída. O sistema recusa a gravação e mostra quanto já foi distribuído; para reduzir, primeiro remova ou ajuste as saídas. Se um dado chegar com total menor (por exemplo, importação antiga), o item aparece como **Excedido** no relatório de saldo, com aviso, e não é corrigido em silêncio.

**Modelo de dados (novo)**
- `distribuicoes`: id, projeto_id (o projeto escolhido; redundante com o item, mas facilita a permissão por linha), item_id (orcamento_itens), turma_id (turmas; núcleo e cidade vêm da turma), quantidade (inteiro maior que zero), data, observacao, criado_por, criado_em. Auditoria em toda alteração.
- A turma passa a existir uma a uma (28 no exemplo: 7 núcleos × 4 turmas), e não só como "4 turmas" numa linha; o importador cria as linhas individuais de `turmas` a partir do cadastro 3.12.
- Regra no banco: soma de `distribuicoes.quantidade` por item ≤ quantidade total do item (verificada na gravação, dentro da transação).
- A mesma regra vale na outra direção: ao reduzir `orcamento_itens.quantidade_total`, o banco confere que ela continua ≥ a soma das saídas (gatilho ou verificação na transação de edição).
- `orcamento_itens.distribuivel` (boolean), verdadeiro para os grupos Materiais, Uniformes, Serviços e Divulgação.

**Permissões (proposta, a confirmar)**: usa a linha Projetos > Estruturação da matriz: Visualizar vê as distribuições, Editar registra e remove saídas. O alcance "Meus projetos" ou "Todos os projetos" vale como nas demais linhas.

**Telas**: `telas/projeto-distribuicao.html` (itens com saldo, por destino, histórico).

**Decisões confirmadas (2026-12-02)**: serviços (ex.: assessoria contábil, sonorização) também são distribuíveis por turma; a turma **não** confirma o recebimento (a saída registrada pelo operador basta).


## 13. Textos longos do projeto (extraídos do PDF, editáveis na revisão)

Decisão (2026-12-02): os textos longos do Projeto Técnico Pedagógico são lidos e ficam editáveis na aba Projeto da revisão, na caixa "Textos do projeto". Cada alteração segue as mesmas regras das demais (valor original no registro, desfazer).

| Campo (`projeto_textos.chave`) | Seção do PDF |
|---|---|
| objetivo_geral | 2.2 |
| objetivos_especificos | 2.3 (lista numerada, a partir de "Objetivos específicos") |
| estruturacao | 3.1 |
| implementacao | 3.2 |
| monitoramento, estrutura_aulas, metodologia_ensino, justificativa_metodologia, detalhamento | 3.3 (separado pelos subtítulos do PDF) |
| inscricoes | 3.4 |
| eventos | 3.5 (introdução e descrição do evento, sem as caixas de seleção) |
| identificacao | 3.8 (parágrafo, sem as opções) |
| divulgacao | 3.9 (parágrafo, sem as opções) |
| acompanhamento | 4.1 |
| consideracoes | 4.2 |

- Limpeza na leitura: remove as linhas "Estou de acordo e ciente", troca marcadores `(cid:127)` por "•" e junta quebras de linha do layout.
- Modelo: tabela `projeto_textos` (projeto_id, chave, texto, atualizado_por, atualizado_em).
- Conferência nova: objetivo geral e objetivos específicos precisam estar preenchidos (erro, bloqueia a confirmação).
