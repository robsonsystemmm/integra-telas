#!/usr/bin/env python3
"""Gera modelo-aceitacao-pdf.pdf a partir de aceitacao-pdf.json.
Uso: python3 -I gerar_modelo_aceitacao.py <saida.pdf> [<resultado.json do verificar_pdf.py --json>]
"""
import json, os, sys
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase.pdfmetrics import registerFontFamily

AQUI = os.path.dirname(os.path.abspath(__file__))
R = json.load(open(os.path.join(AQUI, "aceitacao-pdf.json"), encoding="utf-8"))
pdfmetrics.registerFont(TTFont("DV", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"))
pdfmetrics.registerFont(TTFont("DVB", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"))
registerFontFamily("DV", normal="DV", bold="DVB", italic="DV", boldItalic="DVB")
AZUL = colors.HexColor("#1E3A8A"); CINZA = colors.HexColor("#64748B"); VERDE = colors.HexColor("#0F766E"); LINHA = colors.HexColor("#CBD5E1"); FUNDO = colors.HexColor("#EEF2FF")
B = ParagraphStyle("b", fontName="DV", fontSize=9, leading=12.5, textColor=colors.HexColor("#0F172A"))
S = ParagraphStyle("s", parent=B, fontSize=8, leading=10.5, textColor=CINZA)
H1 = ParagraphStyle("h1", parent=B, fontName="DVB", fontSize=17, leading=21, textColor=AZUL, spaceAfter=4)
H2 = ParagraphStyle("h2", parent=B, fontName="DVB", fontSize=11.5, leading=15, textColor=AZUL, spaceBefore=12, spaceAfter=5)
TH = ParagraphStyle("th", parent=B, fontName="DVB", fontSize=8.5, textColor=colors.white)
P = lambda t, s=B: Paragraph(t, s)


def tab(linhas, larguras, cab=True):
    d = [[P(c, TH) if (cab and i == 0) else P(c, B if i or not cab else TH) for c in l] for i, l in enumerate(linhas)]
    t = Table(d, colWidths=[w * mm for w in larguras], repeatRows=1 if cab else 0)
    st = [("GRID", (0, 0), (-1, -1), 0.5, LINHA), ("VALIGN", (0, 0), (-1, -1), "TOP"), ("LEFTPADDING", (0, 0), (-1, -1), 5), ("RIGHTPADDING", (0, 0), (-1, -1), 5),
          ("TOPPADDING", (0, 0), (-1, -1), 4), ("BOTTOMPADDING", (0, 0), (-1, -1), 4)]
    if cab: st.append(("BACKGROUND", (0, 0), (-1, 0), AZUL))
    t.setStyle(TableStyle(st)); return t


def rodape(c, doc):
    c.saveState(); c.setFont("DV", 7.5); c.setFillColor(CINZA)
    c.drawString(18 * mm, 10 * mm, "INTEGRA · Modelo de aceitação dos PDFs · versão %s (%s)" % (R["versao"], R["data"]))
    c.drawRightString(A4[0] - 18 * mm, 10 * mm, "Página %d" % doc.page); c.restoreState()


def main(saida, resultado=None):
    pj, pl = R["projeto_tecnico"], R["planilha_custos"]
    f = []
    f += [P("INTEGRA – Modelo de aceitação dos PDFs de importação", H1),
          P("Define quando o sistema <b>aceita</b>, <b>aceita com alertas</b> ou <b>recusa</b> os dois PDFs do Transferegov. Vale para a tela Importar projeto, antes de qualquer dado ser lido ou gravado.", B), Spacer(1, 6)]
    f += [tab([["Resultado", "Quando", "O que acontece"],
               ["<b>ACEITO</b>", "Todas as verificações passam.", "Segue para a leitura e a tela de revisão."],
               ["<b>ACEITO COM ALERTAS</b>", "Passa nas verificações obrigatórias, mas algo merece olhar (ex.: totais da planilha que não fecham).", "Segue para a revisão; o operador decide e pode corrigir."],
               ["<b>RECUSADO</b>", "Qualquer verificação obrigatória falha.", "Nada é lido nem gravado. A tela mostra a mensagem de cada falha."]], [38, 80, 56])]
    f += [P("1. Regras gerais", H2),
          tab([["Regra", "Critério"],
               ["Formato", "PDF com texto selecionável, gerado pelo Transferegov. PDF escaneado (imagem) é recusado."],
               ["Tamanho", "Até %d MB por arquivo." % R["limites"]["tamanho_mb"]],
               ["Quantidade", "Sempre os dois arquivos, da mesma proposta, enviados juntos."],
               ["Ordem", "O campo 1 recebe o Projeto Técnico Pedagógico; o campo 2, a Planilha de Custos. Arquivos trocados são recusados."],
               ["Arquivo", "Não pode estar corrompido nem protegido por senha."]], [30, 144])]
    f += [P("2. Projeto Técnico Pedagógico", H2),
          tab([["Verificação", "Critério", "Se falhar"],
               ["Páginas", "De %d a %d (exemplo: %d)." % (pj["paginas"]["min"], pj["paginas"]["max"], pj["paginas"]["exemplo"]), "Recusa: não parece o Projeto Técnico Pedagógico."],
               ["Texto legível", "Cada página com pelo menos %d caracteres de texto." % pj["texto_minimo_por_pagina"], "Recusa: arquivo parece escaneado."],
               ["Título", "A primeira página começa com “%s”." % pj["titulo_primeira_pagina"], "Recusa: arquivo errado."],
               ["Proponente", "Campos “%s”." % "”, “".join(pj["rotulos_obrigatorios"]), "Recusa, citando o campo que falta."],
               ["Seções", "As %d seções numeradas, de %s a %s, nesta ordem de numeração." % (len(pj["secoes_obrigatorias"]), pj["secoes_obrigatorias"][0][0], pj["secoes_obrigatorias"][-1][0]), "Recusa, listando as seções ausentes."],
               ["Fechamento", "A última página traz a declaração de integridade (4.3).", "Recusa: arquivo incompleto."],
               ["Número da proposta", "Formato 000000/0000.", "Recusa."],
               ["CNPJ do proponente", "14 dígitos com dígitos verificadores válidos.", "Recusa."]], [32, 90, 52])]
    f += [P("3. Planilha de Custos", H2),
          tab([["Verificação", "Critério", "Se falhar"],
               ["Páginas", "De %d a %d (exemplo: %d)." % (pl["paginas"]["min"], pl["paginas"]["max"], pl["paginas"]["exemplo"]), "Recusa: não parece a Planilha de Custos."],
               ["Cabeçalho", "Linhas %s na primeira página." % ", ".join(pl["cabecalho"]), "Recusa, citando o que falta."],
               ["Colunas", "Presença de: %s." % ", ".join(pl["colunas"]), "Recusa: o formato mudou."],
               ["Itens", "Numerados em sequência (1, 2, 3…), sem repetição e sem salto.", "Recusa, informando quantos itens foram achados."],
               ["Totais", "Linhas “%s”." % "”, “".join(pl["rodape"]), "Recusa."],
               ["Fecha", "Valor da emenda − total gasto = sobra declarada.", "Alerta: o operador confere na revisão."]], [32, 90, 52])]
    f += [P("4. Conferência entre os dois arquivos", H2),
          tab([["Verificação", "Se falhar"],
               ["Mesmo número de proposta nos dois arquivos.", "Recusa: “Os arquivos são de propostas diferentes (…). Envie os dois da mesma proposta.”"],
               ["Mesmo CNPJ do proponente nos dois arquivos.", "Recusa."],
               ["Proposta ainda não importada.", "Recusa: “A proposta … já foi importada em … Abra o projeto para editar.”"]], [78, 96])]
    if resultado:
        res = json.load(open(resultado, encoding="utf-8"))
        linhas = [["Verificação feita", "Resultado"]] + [[i["mensagem"], {"ok": "OK", "alerta": "ALERTA", "erro": "ERRO"}[i["nivel"]]] for i in res["verificacoes"]]
        f += [P("5. Exemplo: proposta 028029/2026", H2),
              P("Resultado do verificador com os dois PDFs de exemplo: <b>%s</b>." % res["status"], B), Spacer(1, 4), tab(linhas, [150, 24])]
    f += [PageBreak(), P("Registro de aceitação", H1),
          P("Preenchido pelo operador ao confirmar a importação. No sistema, estes dados ficam na auditoria (quem, quando e arquivos recebidos).", B), Spacer(1, 8)]
    campos = [["Proposta nº", ""], ["CNPJ do proponente", ""], ["Projeto Técnico Pedagógico (arquivo)", ""], ["Planilha de Custos (arquivo)", ""],
              ["Data e hora do envio", ""], ["Operador", ""], ["Resultado do verificador", "☐ Aceito     ☐ Aceito com alertas     ☐ Recusado"]]
    t = Table([[P("<b>%s</b>" % a, B), P(b or " ", B)] for a, b in campos], colWidths=[60 * mm, 114 * mm], rowHeights=[9 * mm] * len(campos))
    t.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.5, LINHA), ("BACKGROUND", (0, 0), (0, -1), FUNDO), ("VALIGN", (0, 0), (-1, -1), "MIDDLE")])); f += [t]
    f += [P("Conferência do operador", H2)]
    itens = ["Os dois arquivos são da proposta informada e do mesmo proponente.", "Os alertas do verificador foram lidos e decididos (corrigidos ou mantidos).",
             "Os totais da planilha conferem com o valor de repasse.", "Os dados do proponente (CNPJ, dirigente, e-mail) foram revisados.",
             "Os textos longos do projeto foram lidos e estão completos.", "O RH previsto e os cargos conferem com a planilha."]
    f += [tab([["☐", i] for i in itens], [10, 164], cab=False), Spacer(1, 10), P("Observações do operador", H2)]
    t = Table([[""]], colWidths=[174 * mm], rowHeights=[28 * mm]); t.setStyle(TableStyle([("BOX", (0, 0), (-1, -1), 0.5, LINHA)])); f += [t, Spacer(1, 22)]
    t = Table([[P("Assinatura do operador<br/>Data: ___/___/______", S), P("Assinatura de quem autoriza (quando a regra da ONG exigir)<br/>Data: ___/___/______", S)]], colWidths=[87 * mm, 87 * mm])
    t.setStyle(TableStyle([("LINEABOVE", (0, 0), (-1, 0), 0.5, CINZA), ("LEFTPADDING", (0, 0), (-1, -1), 0), ("TOPPADDING", (0, 0), (-1, -1), 4)])); f += [t]
    SimpleDocTemplate(saida, pagesize=A4, leftMargin=18 * mm, rightMargin=18 * mm, topMargin=16 * mm, bottomMargin=18 * mm,
                      title="INTEGRA - Modelo de aceitação dos PDFs", author="INTEGRA").build(f, onFirstPage=rodape, onLaterPages=rodape)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
