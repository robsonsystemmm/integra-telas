#!/usr/bin/env python3
"""Gera os modelos Excel de importação do INTEGRA.

Uso:  python3 gerar_modelo.py <dados.json> <pasta_saida>

Gera dois arquivos:
  modelo-importacao-projeto.xlsx          (em branco, com listas e conferências)
  modelo-importacao-projeto-exemplo.xlsx  (preenchido com a proposta 028029/2026)

A estrutura das abas é o PADRÃO de importação (ver PADRAO-IMPORTACAO.md).
O importador lê cada aba pela linha 3 (chave técnica), nunca pelo rótulo da linha 4.
"""
import json, sys, os
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.utils import get_column_letter as L

AZUL = "1E3A8A"; VERDE = "0F766E"; CINZA = "64748B"; CLARO = "EEF2FF"; AMAR = "FEF3C7"
thin = Side(style="thin", color="CBD5E1")
BOX = Border(left=thin, right=thin, top=thin, bottom=thin)
F_TIT = Font(name="Calibri", size=14, bold=True, color=AZUL)
F_HD = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
F_KEY = Font(name="Consolas", size=9, color=CINZA)
F_TX = Font(name="Calibri", size=11)
F_NOTE = Font(name="Calibri", size=10, italic=True, color=CINZA)
FILL_REQ = PatternFill("solid", fgColor=AZUL)
FILL_OPT = PatternFill("solid", fgColor=CINZA)
FILL_IN = PatternFill("solid", fgColor="FFFFFF")
FILL_CALC = PatternFill("solid", fgColor="F1F5F9")
WRAP = Alignment(wrap_text=True, vertical="top")

TIPOS_ITEM = ["Recursos Humanos", "Tributo", "Material Esportivo", "Material Esportivo com Cotação",
              "Uniformes", "Serviços", "Identidades/Divulgações", "Alimentação", "Eventos"]
SIMNAO = ["Sim", "Não"]

# ---------------------------------------------------------------- definição do padrão
# (chave, rótulo, tipo, obrigatório, como preencher, exemplo, origem no PDF, destino no banco)
PROPOSTA = [
 ("numero", "Número da proposta", "texto", True, "Formato 000000/0000, igual ao do PDF. Chave de ligação com a Planilha de Custos.", "028029/2026", "Cabeçalho (os dois PDFs)", "projetos.numero_proposta"),
 ("tipo_parceria", "Tipo de parceria", "lista", True, "Escolha na lista.", "Termo de Fomento", "1.1 Dados da proposta", "projetos.tipo_parceria"),
 ("emenda", "Emenda parlamentar", "texto", False, "Número da emenda.", "50006001", "1.1", "projetos.emenda"),
 ("gnd3", "Valor GND3 – material de consumo (R$)", "dinheiro", True, "Em reais, com 2 casas. Use 0 se não houver.", "1959955.90", "1.1", "projetos.gnd3_centavos"),
 ("gnd4", "Valor GND4 – investimento (R$)", "dinheiro", True, "Em reais, com 2 casas. Use 0 se não houver.", "0", "1.1", "projetos.gnd4_centavos"),
 ("repasse", "Valor total de repasse (R$)", "dinheiro", True, "Precisa ser igual a GND3 + GND4 e à soma do Orçamento.", "1959955.90", "1.1", "projetos.repasse_centavos"),
 ("nome", "Nome do projeto", "texto", True, "", "ECOAR Multiplicando Talentos", "2.1", "projetos.nome"),
 ("objeto", "Descrição do objeto", "texto longo", True, "", "Implementação e Desenvolvimento do Projeto…", "2.1", "projetos.objeto"),
 ("dimensoes", "Dimensão do projeto", "lista múltipla (;)", True, "Educacional e/ou Participação, separadas por ponto e vírgula.", "Projeto de Participação", "1.3", "projetos.dimensoes"),
 ("publico_alvo", "Público-alvo", "lista múltipla (;)", True, "Separe por ponto e vírgula.", "Crianças; Adolescentes; Jovens; Adultos; Idosos", "2.3 / 2.4", "projetos.publico_alvo"),
 ("nucleos_declarados", "Número de núcleos", "inteiro", True, "Precisa bater com a aba Núcleos.", "7", "2.3", "projetos.nucleos_declarados"),
 ("publico_direto", "Público direto (beneficiários)", "inteiro", True, "Precisa bater com Modalidades e Turmas.", "700", "2.4", "projetos.publico_direto"),
 ("publico_indireto", "Público indireto", "inteiro", True, "No PDF é 2 × o direto.", "1400", "2.4", "projetos.publico_indireto"),
 ("idade_min", "Idade mínima", "inteiro", True, "A partir de 6 anos.", "7", "2.4", "projetos.idade_min"),
 ("idade_max", "Idade máxima", "inteiro", True, "", "80", "2.4", "projetos.idade_max"),
 ("meses_estruturacao", "Meses de estruturação", "inteiro", True, "", "2", "2.5", "projetos.meses_estruturacao"),
 ("meses_execucao", "Meses de execução", "inteiro", True, "Mínimo 6.", "12", "2.5", "projetos.meses_execucao"),
 ("espacos", "Espaços", "texto", False, "Públicos, privados…", "Públicos", "3.2", "projetos.espacos"),
 ("frequencia_minima", "Frequência mínima (%)", "inteiro", False, "", "70", "3.3", "projetos.frequencia_minima"),
 ("planilha_data", "Data da planilha de custos", "data", False, "dd/mm/aaaa", "16/06/2026", "Planilha de Custos, cabeçalho", "projetos.planilha_data"),
 ("proponente_cnpj", "CNPJ do proponente", "texto", True, "Com ou sem pontuação. O sistema valida os dígitos.", "10.921.631/0001-05", "Proponente", "proponentes.cnpj"),
 ("proponente_nome", "Nome do proponente", "texto", True, "", "Instituto Brasil Campeão", "Proponente", "proponentes.nome"),
 ("proponente_dirigente", "Nome do dirigente", "texto", False, "Nome da pessoa (no PDF de exemplo veio um código).", "44731/2025", "Proponente", "proponentes.dirigente_bruto"),
 ("proponente_telefone", "Telefone do proponente", "texto", False, "", "(21) 98338-3454", "Proponente", "proponentes.telefone"),
 ("proponente_email", "E-mail do proponente", "texto", True, "", "contato@institutobrasilcampeao.org", "Proponente", "proponentes.email"),
 ("elaborador_nome", "Responsável pela elaboração – nome", "texto", False, "", "Marcelo José Rodrigues Maia", "1.2", "projetos.elaborador_nome"),
 ("elaborador_cargo", "Responsável pela elaboração – cargo", "texto", False, "", "Presidente", "1.2", "projetos.elaborador_cargo"),
 ("elaborador_email", "Responsável pela elaboração – e-mail", "texto", False, "", "projetos@institutobrasilcampeao.org", "1.2", "projetos.elaborador_email"),
 ("elaborador_telefone", "Responsável pela elaboração – telefone", "texto", False, "", "(21) 98097-3200", "1.2", "projetos.elaborador_telefone"),
]

TEXTOS = [
 ("objetivo_geral", "Objetivo geral (2.2)", True),
 ("objetivos_especificos", "Objetivos específicos (2.3)", True),
 ("estruturacao", "Estruturação do projeto (3.1)", False),
 ("implementacao", "Implementação (3.2)", False),
 ("monitoramento", "Monitoramento e acompanhamento (3.3)", False),
 ("estrutura_aulas", "Estrutura das aulas (3.3)", False),
 ("metodologia_ensino", "Metodologia de ensino (3.3)", False),
 ("justificativa_metodologia", "Justificativa da metodologia (3.3)", False),
 ("detalhamento", "Detalhamento específico, frequência e avaliação (3.3)", False),
 ("inscricoes", "Inscrições (3.4)", False),
 ("eventos", "Eventos (3.5)", False),
 ("identificacao", "Identificação do projeto (3.8)", False),
 ("divulgacao", "Divulgação do projeto (3.9)", False),
 ("acompanhamento", "Acompanhamento e monitoramento das atividades (4.1)", False),
 ("consideracoes", "Considerações finais (4.2)", False),
]

# abas em tabela: (nome, título, instrução, colunas[(chave, rótulo, tipo, obrig, largura, dica, destino)])
TABELAS = {
 "Localidades": ("Localidades (1.4)", "Uma linha por cidade do projeto.", [
   ("uf", "UF", "texto", True, 16, "Por extenso, como no PDF.", "projeto_localidades.uf_nome"),
   ("cidade", "Cidade", "texto", True, 22, "", "projeto_localidades.cidade"),
   ("idh", "IDH", "decimal", False, 9, "Ex.: 0,799", "projeto_localidades.idh"),
   ("idh_ano", "Ano do IDH", "inteiro", False, 11, "", "projeto_localidades.idh_ano"),
   ("habitantes", "Habitantes", "inteiro", False, 13, "", "projeto_localidades.habitantes"),
   ("habitantes_ano", "Ano da população", "inteiro", False, 15, "", "projeto_localidades.habitantes_ano"),
   ("nucleos", "Núcleos na cidade", "inteiro", True, 15, "", "projeto_localidades.nucleos"),
 ]),
 "Modalidades": ("Modalidades (2.7)", "Uma linha por modalidade. A soma das vagas é o público direto.", [
   ("modalidade", "Modalidade", "texto", True, 28, "", "projeto_modalidades.nome"),
   ("vagas", "Vagas", "inteiro", True, 10, "", "projeto_modalidades.vagas"),
 ]),
 "Núcleos": ("Cadastro de núcleos (3.11)", "Uma linha por núcleo.", [
   ("nucleo", "Núcleo (nº)", "inteiro", True, 12, "1, 2, 3…", "nucleos.numero"),
   ("localidade", "Localidade", "texto", True, 26, "Cidade/UF, como no PDF.", "nucleos.localidade"),
   ("turmas", "Turmas", "inteiro", True, 10, "", "nucleos.turmas"),
 ]),
 "Turmas": ("Cadastro de turmas (3.12)", "Uma linha por grupo de turmas iguais. Carga semanal = turmas × aulas por semana × minutos por aula.", [
   ("nucleo", "Núcleo (nº)", "inteiro", True, 12, "Precisa existir na aba Núcleos.", "turmas.nucleo"),
   ("modalidade", "Modalidade", "texto", True, 20, "Precisa existir na aba Modalidades.", "turmas.modalidade"),
   ("dias", "Dias", "texto", True, 20, "Ex.: Segunda e quarta", "turmas.dias"),
   ("beneficiarios", "Beneficiários", "inteiro", True, 14, "Total do grupo.", "turmas.beneficiarios"),
   ("turmas", "Turmas", "inteiro", True, 9, "", "turmas.quantidade"),
   ("aulas_semana", "Aulas por semana", "inteiro", True, 16, "", "turmas.aulas_semana"),
   ("minutos_aula", "Minutos por aula", "inteiro", True, 16, "120 = 2 horas.", "turmas.minutos_aula"),
 ]),
 "Orçamento": ("Itens do orçamento (Planilha de Custos)", "Uma linha por item, na mesma ordem da planilha. Valores em reais.", [
   ("n", "Nº do item", "inteiro", True, 9, "Único no arquivo.", "orcamento_itens.numero"),
   ("tipo", "Tipo", "lista", True, 24, "Escolha na lista.", "orcamento_itens.tipo"),
   ("item", "Item", "texto", True, 40, "", "orcamento_itens.descricao"),
   ("quantidade", "Quantidade", "inteiro", True, 12, "Pessoas, unidades, etc.", "orcamento_itens.quantidade"),
   ("unidade", "Unidade", "texto", False, 12, "unidades, serviço…", "orcamento_itens.unidade"),
   ("periodo", "Período", "texto", False, 14, "Ex.: 12 meses, 7 diárias, —", "orcamento_itens.periodo"),
   ("quantidade_total", "Quantidade total", "inteiro", True, 14, "Quantidade × período. É a quantidade que a distribuição usa.", "orcamento_itens.total_un"),
   ("frequencia", "Frequência", "texto", False, 14, "meses, diárias, ---", "orcamento_itens.frequencia"),
   ("valor_unitario", "Valor unitário (R$)", "dinheiro", True, 16, "", "orcamento_itens.unitario_centavos"),
   ("valor_total", "Valor total (R$)", "dinheiro", True, 16, "Quantidade total × valor unitário.", "orcamento_itens.total_centavos"),
   ("memoria", "Memória de cálculo", "texto longo", False, 50, "", "orcamento_itens.memoria"),
 ]),
 "Cotações": ("Cotações dos itens", "Uma linha por cotação. Itens de material esportivo e uniformes costumam não ter cotação.", [
   ("item_n", "Nº do item", "inteiro", True, 10, "Precisa existir na aba Orçamento.", "cotacoes.item_numero"),
   ("fornecedor", "Fornecedor", "texto", True, 44, "", "cotacoes.empresa"),
   ("cnpj", "CNPJ", "texto", True, 20, "O sistema valida os dígitos.", "cotacoes.cnpj"),
   ("valor_unitario", "Valor unitário (R$)", "dinheiro", True, 16, "", "cotacoes.unitario_centavos"),
   ("valor_total", "Valor total (R$)", "dinheiro", True, 16, "", "cotacoes.total_centavos"),
 ]),
 "RH": ("Quadro de cargos previsto (RH)", "Só o quadro previsto na proposta; pessoas reais entram depois. Itens: números dos itens do Orçamento (remuneração; encargos), separados por ponto e vírgula.", [
   ("cargo", "Cargo", "texto", True, 28, "", "cargos_rh.cargo"),
   ("tipo", "Tipo", "texto", True, 22, "Coordenador Geral, Professor, Monitor…", "cargos_rh.tipo"),
   ("carga_semanal", "Carga (h/sem)", "inteiro", True, 14, "", "cargos_rh.carga_horaria"),
   ("quantidade", "Quantidade", "inteiro", True, 12, "", "cargos_rh.quantidade"),
   ("meses", "Meses", "inteiro", True, 9, "", "cargos_rh.meses"),
   ("itens", "Itens do orçamento", "lista (;)", True, 20, "Ex.: 5; 6", "cargo_itens"),
   ("tickets", "Itens de ticket", "lista (;)", False, 18, "Ex.: 18", "cargo_itens (ticket)"),
 ]),
 "Opções": ("Opções marcadas no formulário", "Uma linha por caixa de seleção do PDF. Use a lista Sim/Não.", [
   ("grupo", "Grupo", "texto", True, 28, "Ex.: Meios de divulgação", "projeto_opcoes.grupo"),
   ("opcao", "Opção", "texto", True, 44, "", "projeto_opcoes.opcao"),
   ("marcado", "Marcado", "lista", True, 12, "Sim ou Não.", "projeto_opcoes.marcado"),
 ]),
 "Eventos": ("Eventos (3.5)", "Uma linha por tipo de evento.", [
   ("tipo", "Evento", "texto", True, 28, "Evento de Abertura, Evento de Encerramento, Não haverá eventos.", "projeto_eventos.tipo"),
   ("marcado", "Marcado", "lista", True, 12, "Sim ou Não.", "projeto_eventos.marcado"),
   ("realizacao", "Realização", "lista", False, 18, "Por projeto ou Por núcleo.", "projeto_eventos.realizacao"),
   ("origem", "Origem dos recursos", "texto", False, 34, "", "projeto_eventos.origem"),
   ("total", "Total de eventos", "inteiro", False, 16, "", "projeto_eventos.total"),
 ]),
}
ORDEM = ["Localidades", "Modalidades", "Núcleos", "Turmas", "Orçamento", "Cotações", "RH", "Opções", "Eventos"]


def titulo(ws, t, sub, ncols):
    ws["A1"] = t; ws["A1"].font = F_TIT
    ws["A2"] = sub; ws["A2"].font = F_NOTE; ws["A2"].alignment = Alignment(wrap_text=True, vertical="top")
    if ncols > 1:
        ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=max(ncols, 4))
    ws.row_dimensions[2].height = 32


def tabela(wb, nome, rows):
    t, sub, cols = TABELAS[nome]
    ws = wb.create_sheet(nome)
    titulo(ws, t, sub, len(cols))
    for i, (k, lab, tipo, obr, w, dica, dest) in enumerate(cols, 1):
        c = ws.cell(row=3, column=i, value=k); c.font = F_KEY; c.alignment = Alignment(horizontal="center")
        h = ws.cell(row=4, column=i, value=lab + (" *" if obr else ""))
        h.font = F_HD; h.fill = FILL_REQ if obr else FILL_OPT; h.alignment = Alignment(wrap_text=True, vertical="center"); h.border = BOX
        ws.column_dimensions[L(i)].width = w
    ws.row_dimensions[4].height = 34
    ws.freeze_panes = "A5"
    n = max(len(rows), 1)
    last = 4 + max(n + 20, 40)  # linhas preparadas para preenchimento
    for r in range(5, last + 1):
        for i, (k, lab, tipo, obr, w, dica, dest) in enumerate(cols, 1):
            c = ws.cell(row=r, column=i); c.border = BOX; c.font = F_TX
            if tipo == "dinheiro": c.number_format = '#,##0.00'
            if tipo == "inteiro": c.number_format = '0'
            if tipo == "texto longo": c.alignment = WRAP
    for j, row in enumerate(rows):
        for i, v in enumerate(row, 1):
            ws.cell(row=5 + j, column=i, value=v)
    # validações
    keys = [c[0] for c in cols]
    def dv(kind, formula1=None, col=None, **kw):
        d = DataValidation(type=kind, formula1=formula1, allow_blank=True, showErrorMessage=True, **kw)
        ws.add_data_validation(d)
        d.add(f"{L(keys.index(col) + 1)}5:{L(keys.index(col) + 1)}{last}")
    if nome == "Orçamento":
        dv("list", '"' + ",".join(TIPOS_ITEM) + '"', "tipo", errorTitle="Tipo inválido", error="Escolha um tipo da lista.")
    if "marcado" in keys:
        dv("list", '"Sim,Não"', "marcado", errorTitle="Valor inválido", error="Use Sim ou Não.")
    if nome == "Eventos":
        dv("list", '"Por projeto,Por núcleo"', "realizacao", errorTitle="Valor inválido", error="Use Por projeto ou Por núcleo.")
    for k, (kind, lo) in {"quantidade": ("whole", 0), "quantidade_total": ("whole", 0), "vagas": ("whole", 0), "beneficiarios": ("whole", 0),
                          "turmas": ("whole", 0), "n": ("whole", 1), "nucleo": ("whole", 1), "item_n": ("whole", 1), "meses": ("whole", 0)}.items():
        if k in keys:
            d = DataValidation(type=kind, operator="greaterThanOrEqual", formula1=str(lo), allow_blank=True, showErrorMessage=True,
                               errorTitle="Valor inválido", error="Digite um número inteiro.")
            ws.add_data_validation(d); d.add(f"{L(keys.index(k) + 1)}5:{L(keys.index(k) + 1)}{last}")
    for k in ("valor_unitario", "valor_total"):
        if k in keys:
            d = DataValidation(type="decimal", operator="greaterThanOrEqual", formula1="0", allow_blank=True, showErrorMessage=True,
                               errorTitle="Valor inválido", error="Digite o valor em reais, sem R$. Ex.: 1810,00")
            ws.add_data_validation(d); d.add(f"{L(keys.index(k) + 1)}5:{L(keys.index(k) + 1)}{last}")
    return ws


def kv(wb, nome, tit, sub, itens, valores, largura_v=70, longo=False):
    """Aba de chave/valor. itens: (chave, rótulo, obrigatório, dica, extra...)"""
    ws = wb.create_sheet(nome)
    titulo(ws, tit, sub, 4)
    for i, (h, w) in enumerate([("Campo", 44), ("Valor", largura_v), ("Chave técnica", 24), ("Como preencher", 60)], 1):
        c = ws.cell(row=3, column=i, value=h); c.font = F_HD; c.fill = FILL_OPT; c.border = BOX
        ws.column_dimensions[L(i)].width = w
    for j, (k, lab, obr, dica) in enumerate(itens):
        r = 4 + j
        a = ws.cell(row=r, column=1, value=lab + (" *" if obr else "")); a.font = Font(name="Calibri", size=11, bold=obr); a.border = BOX; a.alignment = WRAP
        b = ws.cell(row=r, column=2, value=valores.get(k)); b.border = BOX; b.alignment = WRAP; b.fill = FILL_IN; b.font = F_TX
        c = ws.cell(row=r, column=3, value=k); c.font = F_KEY; c.border = BOX
        d = ws.cell(row=r, column=4, value=dica); d.font = F_NOTE; d.border = BOX; d.alignment = WRAP
        if longo:
            ws.row_dimensions[r].height = 90
    ws.freeze_panes = "A4"
    return ws


def conferencia(wb):
    ws = wb.create_sheet("Conferência")
    titulo(ws, "Conferência antes de enviar", "Esta aba confere o arquivo por fórmulas, com as mesmas regras que o sistema aplica na importação. Tudo deve estar com OK.", 4)
    for i, (h, w) in enumerate([("Conferência", 62), ("Valor A", 18), ("Valor B", 18), ("Resultado", 14)], 1):
        c = ws.cell(row=3, column=i, value=h); c.font = F_HD; c.fill = FILL_REQ; c.border = BOX
        ws.column_dimensions[L(i)].width = w
    # localização das colunas
    def col(aba, chave):
        keys = [c[0] for c in TABELAS[aba][2]]
        return L(keys.index(chave) + 1)
    P = {k: 4 + i for i, (k, *_r) in enumerate(PROPOSTA)}
    pv = lambda k: f"Proposta!$B${P[k]}"
    fim = 400
    rng = lambda aba, chave: f"'{aba}'!${col(aba, chave)}$5:${col(aba, chave)}${fim}"
    lin = [
     ("Soma dos itens do Orçamento = valor de repasse", f"=ROUND(SUM({rng('Orçamento','valor_total')}),2)", f"=ROUND({pv('repasse')},2)"),
     ("Repasse = GND3 + GND4", f"=ROUND({pv('repasse')},2)", f"=ROUND({pv('gnd3')}+{pv('gnd4')},2)"),
     ("Vagas das modalidades = público direto", f"=SUM({rng('Modalidades','vagas')})", f"={pv('publico_direto')}"),
     ("Beneficiários das turmas = público direto", f"=SUM({rng('Turmas','beneficiarios')})", f"={pv('publico_direto')}"),
     ("Número de núcleos declarado = núcleos cadastrados", f"={pv('nucleos_declarados')}", f"=COUNT({rng('Núcleos','nucleo')})"),
     ("Núcleos por localidade = núcleos cadastrados", f"=SUM({rng('Localidades','nucleos')})", f"=COUNT({rng('Núcleos','nucleo')})"),
     ("Turmas dos núcleos = turmas cadastradas", f"=SUM({rng('Núcleos','turmas')})", f"=SUM({rng('Turmas','turmas')})"),
     ("Público indireto = 2 × público direto", f"={pv('publico_indireto')}", f"=2*{pv('publico_direto')}"),
     ("Execução de pelo menos 6 meses", f"={pv('meses_execucao')}", ">=6"),
     ("Itens do Orçamento: quantidade total × unitário = total (itens divergentes)",
      f"=SUMPRODUCT(--(ABS(ROUND({rng('Orçamento','quantidade_total')}*{rng('Orçamento','valor_unitario')},2)-ROUND({rng('Orçamento','valor_total')},2))>0.011))", "=0"),
     ("Números de item repetidos no Orçamento", f"=SUMPRODUCT(({rng('Orçamento','n')}<>\"\")*(COUNTIF({rng('Orçamento','n')},{rng('Orçamento','n')})>1))", "=0"),
     ("Objetivo geral e objetivos específicos preenchidos (campos vazios)", f"=COUNTBLANK(Textos!$B$4:$B$5)", "=0"),
    ]
    for j, (txt, a, b) in enumerate(lin):
        r = 4 + j
        ws.cell(row=r, column=1, value=txt).alignment = WRAP
        ws.cell(row=r, column=2, value=a); ws.cell(row=r, column=3, value=(b if not str(b).startswith(">=") else "mín. 6"))
        if str(b).startswith(">="):
            ws.cell(row=r, column=4, value=f'=IF(B{r}>=6,"OK","Conferir")')
        else:
            ws.cell(row=r, column=4, value=f'=IF(B{r}=C{r},"OK","Conferir")')
        for c in range(1, 5):
            ws.cell(row=r, column=c).border = BOX
        for c in (2, 3): ws.cell(row=r, column=c).number_format = '#,##0.00'
    n = 4 + len(lin)
    ws.cell(row=n + 1, column=1, value="Resumo").font = Font(bold=True)
    ws.cell(row=n + 1, column=4, value=f'=IF(COUNTA({rng("Orçamento","n")})=0,"Preencha o arquivo",IF(COUNTIF(D4:D{n-1},"Conferir")=0,"Tudo OK",COUNTIF(D4:D{n-1},"Conferir")&" a conferir"))').font = Font(bold=True, color=VERDE)
    ws.cell(row=n + 3, column=1, value="Observação: o sistema repete estas conferências ao ler o arquivo. Alertas (como CNPJ inválido) aparecem na tela de revisão, onde podem ser corrigidos.").font = F_NOTE
    ws.merge_cells(start_row=n + 3, start_column=1, end_row=n + 3, end_column=4)
    ws.cell(row=n + 3, column=1).alignment = WRAP; ws.row_dimensions[n + 3].height = 32
    return ws


def leiame(wb, exemplo):
    ws = wb.active; ws.title = "LEIA-ME"
    ws.column_dimensions["A"].width = 120
    linhas = [
     ("INTEGRA – Modelo de importação de projeto" + (" (EXEMPLO preenchido: proposta 028029/2026)" if exemplo else ""), F_TIT),
     ("Este arquivo é o padrão para importar um projeto, com Projeto, Financeiro e RH numa única planilha. O sistema também aceita os dois PDFs do Transferegov (Projeto Técnico Pedagógico + Planilha de Custos); os campos são os mesmos.", F_TX),
     ("Versão do padrão: 1.0 (02/12/2026)", F_NOTE),
     ("", F_TX),
     ("Como usar", Font(bold=True, size=12, color=AZUL)),
     ("1. Preencha as abas na ordem: Proposta, Textos, Localidades, Modalidades, Núcleos, Turmas, Orçamento, Cotações, RH, Opções, Eventos.", F_TX),
     ("2. Campos com asterisco (*) no título são obrigatórios. Células com lista (tipo, Sim/Não) devem ser escolhidas na lista.", F_TX),
     ("3. Confira a aba Conferência: todas as linhas devem estar com OK antes de enviar.", F_TX),
     ("4. Salve como .xlsx e envie na tela Importar projeto. Nada é gravado de imediato: você confere tudo na tela de revisão e só depois confirma.", F_TX),
     ("", F_TX),
     ("Regras do padrão", Font(bold=True, size=12, color=AZUL)),
     ("• Não renomeie abas, não troque a ordem das colunas e não apague as linhas 3 (chave técnica) e 4 (título). O sistema lê pela chave técnica da linha 3.", F_TX),
     ("• Dinheiro em reais, com 2 casas, sem o símbolo R$ (ex.: 1810,00). Datas como dd/mm/aaaa. Listas com mais de um valor, separadas por ponto e vírgula.", F_TX),
     ("• Uma proposta por arquivo. Se a proposta já foi importada, o sistema avisa e não cria outro projeto.", F_TX),
     ("• Tamanho máximo do arquivo: 20 MB. Formatos aceitos: .xlsx (modelo) ou os 2 PDFs do Transferegov.", F_TX),
     ("• Fórmulas e macros não são lidas: escreva os valores finais (a aba Conferência é a única com fórmulas, e é ignorada na importação).", F_TX),
     ("", F_TX),
     ("Cores", Font(bold=True, size=12, color=AZUL)),
     ("Título azul = campo obrigatório · título cinza = opcional · letra pequena cinza = chave técnica (não mexer).", F_TX),
    ]
    for i, (t, f) in enumerate(linhas, 1):
        c = ws.cell(row=i, column=1, value=t); c.font = f; c.alignment = Alignment(wrap_text=True, vertical="top")
    ws.sheet_view.showGridLines = False


def dicionario(wb):
    ws = wb.create_sheet("Dicionário")
    titulo(ws, "Dicionário de campos", "Todas as chaves do padrão, com tipo, obrigatoriedade, onde estão no PDF e onde vão no banco. Esta aba é só de consulta.", 8)
    heads = [("Aba", 14), ("Chave técnica", 24), ("Tipo", 16), ("Obrigatório", 12), ("Como preencher", 56), ("Exemplo", 36), ("Origem no PDF", 26), ("Destino no banco", 34)]
    for i, (h, w) in enumerate(heads, 1):
        c = ws.cell(row=3, column=i, value=h); c.font = F_HD; c.fill = FILL_REQ; c.border = BOX
        ws.column_dimensions[L(i)].width = w
    r = 4
    def put(vals):
        nonlocal r
        for i, v in enumerate(vals, 1):
            c = ws.cell(row=r, column=i, value=v); c.border = BOX; c.alignment = WRAP; c.font = F_TX
        r += 1
    for k, lab, tipo, obr, dica, ex, orig, dest in PROPOSTA:
        put(["Proposta", k, tipo, "Sim" if obr else "Não", dica or lab, ex, orig, dest])
    for k, lab, obr in TEXTOS:
        put(["Textos", k, "texto longo", "Sim" if obr else "Não", lab, "", lab.split("(")[-1].rstrip(")") if "(" in lab else "", "projeto_textos.texto (chave " + k + ")"])
    for aba in ORDEM:
        for k, lab, tipo, obr, w, dica, dest in TABELAS[aba][2]:
            put([aba, k, tipo, "Sim" if obr else "Não", dica or lab, "", "", dest])
    ws.freeze_panes = "A4"


def montar(dados, exemplo, saida):
    wb = Workbook()
    leiame(wb, exemplo)
    D = dados
    P = D["proposta"]
    vals = {}
    if exemplo:
        pr = P["proponente"]; el = P["elaborador"]
        vals = {
         "numero": P["numero"], "tipo_parceria": P["tipo_parceria"], "emenda": P["emenda"], "gnd3": P["gnd3"] / 100, "gnd4": P["gnd4"] / 100,
         "repasse": P["repasse"] / 100, "nome": P["nome"], "objeto": P["objeto"], "dimensoes": "; ".join(P["dimensoes"]),
         "publico_alvo": "; ".join(P["publico_alvo"]), "nucleos_declarados": P["nucleos_declarados"], "publico_direto": P["publico_direto"],
         "publico_indireto": P["publico_indireto"], "idade_min": P["idade"][0], "idade_max": P["idade"][1],
         "meses_estruturacao": P["meses"]["est"], "meses_execucao": P["meses"]["exe"], "espacos": P["espacos"], "frequencia_minima": P["freq_min"],
         "planilha_data": P["planilha"]["data"], "proponente_cnpj": pr["cnpj"], "proponente_nome": pr["nome"], "proponente_dirigente": pr["dirigente"],
         "proponente_telefone": pr["tel"], "proponente_email": pr["email"], "elaborador_nome": el["nome"], "elaborador_cargo": el["cargo"],
         "elaborador_email": el["email"], "elaborador_telefone": el["tel"]}
    ws = kv(wb, "Proposta", "Proposta e proponente", "Preencha a coluna Valor. Os dados vêm do Projeto Técnico Pedagógico (1.1 a 2.5) e do cabeçalho da Planilha de Custos.",
            [(k, lab, obr, dica) for k, lab, tipo, obr, dica, *_ in PROPOSTA], vals)
    # validações da aba Proposta
    idx = {k: 4 + i for i, (k, *_r) in enumerate(PROPOSTA)}
    d = DataValidation(type="list", formula1='"Convênio,Termo de Fomento"', allow_blank=False, showErrorMessage=True, errorTitle="Valor inválido", error="Escolha na lista.")
    ws.add_data_validation(d); d.add(f"B{idx['tipo_parceria']}")
    for k in ("gnd3", "gnd4", "repasse"):
        ws[f"B{idx[k]}"].number_format = "#,##0.00"
    for k in ("numero", "emenda", "proponente_cnpj", "proponente_telefone", "elaborador_telefone", "planilha_data"):
        ws[f"B{idx[k]}"].number_format = "@"
    tx = D.get("textos", {})
    kv(wb, "Textos", "Textos longos do projeto", "Copie e cole os textos do Projeto Técnico Pedagógico. Objetivo geral e objetivos específicos são obrigatórios.",
       [(k, lab, obr, "") for k, lab, obr in TEXTOS], tx if exemplo else {}, largura_v=100, longo=True)
    # tabelas
    R = {}
    if exemplo:
        R["Localidades"] = [[l[0], l[1], float(l[2].replace(",", ".")), l[3], l[4], l[5], l[6]] for l in D["localidades"]]
        R["Modalidades"] = D["modalidades"]
        R["Núcleos"] = D["nucleos"]
        R["Turmas"] = D["turmas"]
        R["Orçamento"] = [[i["n"], i["tipo"], i["item"], i["qtd"], i["unid"], i["periodo"], i["total_un"], i["freq"], i["un"] / 100, i["tot"] / 100, i.get("memoria", "")] for i in D["itens"]]
        R["Cotações"] = [[i["n"], c["empresa"], c["cnpj"], c["un"] / 100, c["tot"] / 100] for i in D["itens"] for c in i["cot"]]
        R["RH"] = [[c["cargo"], c["tipo"], c["carga"], c["qtd"], c["meses"], "; ".join(map(str, c["itens"])), "; ".join(map(str, c["tickets"]))] for c in D["cargos"]]
        R["Opções"] = [[g, o[0], "Sim" if o[1] else "Não"] for g, a in D["opcoes"].items() for o in a]
        R["Eventos"] = [[e["tipo"], "Sim" if e["marcado"] else "Não", e.get("realizacao", ""), e.get("origem", ""), e.get("total", "")] for e in D["eventos"]]
    for aba in ORDEM:
        tabela(wb, aba, R.get(aba, []))
    conferencia(wb)
    dicionario(wb)
    wb.save(saida)


if __name__ == "__main__":
    dados = json.load(open(sys.argv[1], encoding="utf-8"))
    out = sys.argv[2]
    os.makedirs(out, exist_ok=True)
    montar(dados, False, os.path.join(out, "modelo-importacao-projeto.xlsx"))
    montar(dados, True, os.path.join(out, "modelo-importacao-projeto-exemplo.xlsx"))
    print("ok")
