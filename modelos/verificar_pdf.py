#!/usr/bin/env python3
"""Verificador de aceitação dos PDFs do Transferegov (protótipo da 1ª etapa do importador).

Uso:  python3 -I verificar_pdf.py <projeto_tecnico.pdf> <planilha_custos.pdf> [--json]
Lê as regras de aceitacao-pdf.json (mesma pasta). Não grava nada.
Resultado: ACEITO, ACEITO COM ALERTAS ou RECUSADO (qualquer erro recusa).
"""
import json, os, re, sys, unicodedata
import pdfplumber

AQUI = os.path.dirname(os.path.abspath(__file__))
R = json.load(open(os.path.join(AQUI, "aceitacao-pdf.json"), encoding="utf-8"))


def norm(s):
    return unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().upper()


def cnpj_ok(c):
    d = re.sub(r"\D", "", c)
    if len(d) != 14 or len(set(d)) == 1:
        return False
    def dv(b, pesos):
        s = sum(int(x) * p for x, p in zip(b, pesos)); r = s % 11
        return "0" if r < 2 else str(11 - r)
    p1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]; p2 = [6] + p1
    return d[12] == dv(d[:12], p1) and d[13] == dv(d[:13], p2)


class Rel:
    def __init__(s): s.itens = []
    def add(s, nivel, id_, ok, msg_ok, msg_erro):
        s.itens.append({"id": id_, "nivel": "ok" if ok else nivel, "mensagem": msg_ok if ok else msg_erro})
    def status(s):
        if any(i["nivel"] == "erro" for i in s.itens): return "RECUSADO"
        if any(i["nivel"] == "alerta" for i in s.itens): return "ACEITO COM ALERTAS"
        return "ACEITO"


def abrir(caminho, rel, rot):
    lim = R["limites"]
    if not caminho.lower().endswith(lim["extensao"]):
        rel.add("erro", rot + ".extensao", False, "", "Este arquivo não é um PDF. Envie o PDF gerado pelo Transferegov."); return None
    if os.path.getsize(caminho) > lim["tamanho_mb"] * 1048576:
        rel.add("erro", rot + ".tamanho", False, "", "O arquivo passa de 20 MB. Envie um arquivo menor."); return None
    try:
        pdf = pdfplumber.open(caminho)
        pdf.pages[0]
    except Exception:
        rel.add("erro", rot + ".abrir", False, "", "Não consegui abrir este arquivo (corrompido ou protegido por senha). Nada foi gravado."); return None
    return pdf


def paginas(pdf):
    return [(p.extract_text() or "") for p in pdf.pages]


def verifica_projeto(caminho, rel):
    c = R["projeto_tecnico"]; pdf = abrir(caminho, rel, "projeto"); info = {}
    if not pdf: return info
    tx = paginas(pdf); n = len(tx); todo = "\n".join(tx); T = norm(todo)
    rel.add("erro", "projeto.paginas", c["paginas"]["min"] <= n <= c["paginas"]["max"], f"Projeto: {n} páginas (esperado {c['paginas']['min']} a {c['paginas']['max']}).",
            f"Projeto: {n} páginas, fora do esperado ({c['paginas']['min']} a {c['paginas']['max']}). Este não parece o Projeto Técnico Pedagógico.")
    vazias = [i + 1 for i, t in enumerate(tx) if len(t.strip()) < c["texto_minimo_por_pagina"]]
    rel.add("erro", "projeto.texto", not vazias, "Projeto: todas as páginas têm texto legível.",
            "Projeto: páginas sem texto (%s). O arquivo parece escaneado; envie o PDF original do Transferegov." % ", ".join(map(str, vazias[:8])))
    rel.add("erro", "projeto.titulo", norm(c["titulo_primeira_pagina"]) in norm(tx[0][:400]), "Projeto: título “PROJETO TÉCNICO PEDAGÓGICO” na primeira página.",
            "Projeto: a primeira página não começa com “PROJETO TÉCNICO PEDAGÓGICO”. Confira se enviou o arquivo certo.")
    falt_r = [r for r in c["rotulos_obrigatorios"] if norm(r) not in T]
    rel.add("erro", "projeto.rotulos", not falt_r, "Projeto: dados do proponente presentes.", "Projeto: faltam os campos " + ", ".join(falt_r) + ".")
    falt_s = []
    for num, tit in c["secoes_obrigatorias"]:
        if not re.search(r"(?m)^\s*" + re.escape(num) + r"\s+.*" + re.escape(norm(tit)).replace("\\ ", r"\s+"), "\n".join(norm(l) for l in todo.split("\n"))):
            falt_s.append(f"{num} {tit.capitalize()}")
    rel.add("erro", "projeto.secoes", not falt_s, f"Projeto: as {len(c['secoes_obrigatorias'])} seções obrigatórias estão presentes.",
            "Projeto: faltam as seções " + "; ".join(falt_s[:6]) + ("…" if len(falt_s) > 6 else "") + ".")
    rel.add("erro", "projeto.fechamento", norm(c["fechamento"]) in norm(tx[-1]), "Projeto: termina na declaração de integridade (4.3).",
            "Projeto: a última página não traz a declaração de integridade (4.3). O arquivo pode estar incompleto.")
    m = re.search(r"N[úu]mero da Proposta\s+(\d{5,7}/\d{4})", todo); k = re.search(r"CNPJ Proponente\s+([\d./-]{14,18})", todo)
    rel.add("erro", "projeto.numero", bool(m), "Projeto: número da proposta " + (m.group(1) if m else "") + ".", "Projeto: não encontrei o número da proposta no formato 000000/0000.")
    rel.add("erro", "projeto.cnpj", bool(k) and cnpj_ok(k.group(1)), "Projeto: CNPJ do proponente com dígitos válidos.",
            "Projeto: CNPJ do proponente ausente ou com dígitos inválidos" + (f" ({k.group(1)})" if k else "") + ".")
    info.update(numero=m.group(1) if m else None, cnpj=re.sub(r"\D", "", k.group(1)) if k else None, paginas=n)
    return info


def dinheiro(s):
    return round(float(s.replace(".", "").replace(",", ".")) * 100)


def verifica_planilha(caminho, rel):
    c = R["planilha_custos"]; pdf = abrir(caminho, rel, "planilha"); info = {}
    if not pdf: return info
    tx = paginas(pdf); n = len(tx); todo = "\n".join(tx); T = norm(todo)
    rel.add("erro", "planilha.paginas", c["paginas"]["min"] <= n <= c["paginas"]["max"], f"Planilha: {n} páginas.",
            f"Planilha: {n} páginas, fora do esperado ({c['paginas']['min']} a {c['paginas']['max']}). Este não parece a Planilha de Custos.")
    rel.add("erro", "planilha.texto", all(len(t.strip()) > 40 for t in tx), "Planilha: todas as páginas têm texto legível.",
            "Planilha: há páginas sem texto. O arquivo parece escaneado; envie o PDF original.")
    cab = tx[0][:600]
    falt = [x for x in c["cabecalho"] if norm(x) not in norm(cab)]
    rel.add("erro", "planilha.cabecalho", not falt, "Planilha: cabeçalho com proposta, CNPJ, nome e data.", "Planilha: faltam no cabeçalho " + ", ".join(falt) + ".")
    falt = [x for x in c["colunas"] if norm(x) not in T]
    rel.add("erro", "planilha.colunas", not falt, "Planilha: colunas esperadas presentes.", "Planilha: não achei as colunas " + ", ".join(falt) + ". O formato mudou?")
    falt = [x for x in c["rodape"] if norm(x) not in T]
    rel.add("erro", "planilha.rodape", not falt, "Planilha: totais de fechamento presentes.", "Planilha: faltam os totais de fechamento (" + ", ".join(falt) + ").")
    nums = []
    for pg in pdf.pages:
        for tb in pg.extract_tables():
            for r in tb:
                if r and r[0] and re.fullmatch(r"\d{1,3}", r[0].strip()): nums.append(int(r[0]))
    seq = bool(nums) and nums == list(range(1, len(nums) + 1))
    rel.add("erro", "planilha.itens", seq, f"Planilha: {len(nums)} itens numerados em sequência.",
            "Planilha: a numeração dos itens tem salto ou repetição" + (f" (achei {len(nums)} itens)" if nums else " (nenhum item encontrado)") + ".")
    mp = re.search(r"PROPOSTA:\s*(\d{5,7}/\d{4})", cab); mc = re.search(r"CNPJ:\s*([\d./-]{14,18})", cab)
    rel.add("erro", "planilha.numero", bool(mp), "Planilha: número da proposta " + (mp.group(1) if mp else "") + ".", "Planilha: não encontrei o número da proposta no cabeçalho.")
    em = re.search(r"Valor total da emenda \(or[çc]amento\):\s*([\d.]+,\d{2})", todo)
    gs = re.search(r"Total gasto na planilha[^:]*:\s*([\d.]+,\d{2})", todo)
    so = re.search(r"Valor da sobra:\s*([\d.]+,\d{2})", todo)
    ok = bool(em and gs and so)
    rel.add("erro", "planilha.totais", ok, "Planilha: totais de emenda, gasto e sobra lidos.", "Planilha: não consegui ler os totais de emenda, gasto e sobra.")
    if ok:
        e, g, s_ = dinheiro(em.group(1)), dinheiro(gs.group(1)), dinheiro(so.group(1))
        rel.add("alerta", "planilha.fecha", e - g == s_, f"Planilha: emenda − gasto = sobra (R$ {em.group(1)} − R$ {gs.group(1)} = R$ {so.group(1)}).",
                f"Planilha: emenda − gasto não é igual à sobra declarada (R$ {em.group(1)} − R$ {gs.group(1)} ≠ R$ {so.group(1)}). O operador confere na revisão.")
        info["emenda"] = e
    info.update(numero=mp.group(1) if mp else None, cnpj=re.sub(r"\D", "", mc.group(1)) if mc else None, itens=len(nums), paginas=n)
    return info


def main():
    if len(sys.argv) < 3:
        print(__doc__); sys.exit(2)
    rel = Rel()
    a = verifica_projeto(sys.argv[1], rel); b = verifica_planilha(sys.argv[2], rel)
    if a.get("numero") and b.get("numero"):
        rel.add("erro", "cruz.numero", a["numero"] == b["numero"], f"Os dois arquivos são da proposta {a['numero']}.",
                f"Os arquivos são de propostas diferentes ({a['numero']} e {b['numero']}). Envie os dois da mesma proposta.")
    if a.get("cnpj") and b.get("cnpj"):
        rel.add("erro", "cruz.cnpj", a["cnpj"] == b["cnpj"], "Os dois arquivos têm o mesmo CNPJ do proponente.",
                "Os arquivos têm CNPJ de proponente diferente. Envie os dois da mesma proposta.")
    out = {"status": rel.status(), "arquivos": {"projeto": a, "planilha": b}, "verificacoes": rel.itens}
    if "--json" in sys.argv:
        print(json.dumps(out, ensure_ascii=False, indent=1))
    else:
        print("RESULTADO:", out["status"])
        for i in rel.itens:
            print({"ok": "  [ok]    ", "alerta": "  [alerta]", "erro": "  [ERRO]  "}[i["nivel"]], i["mensagem"])
    sys.exit(0 if out["status"] != "RECUSADO" else 1)


if __name__ == "__main__":
    main()
