/* INTEGRA - relatórios do projeto importado (referência, sem dependências).
   Cada relatório recebe um projeto e os filtros e devolve colunas, linhas e totais, que servem para a tela e para a
   exportação em PDF e XLSX (exportar.js). No sistema real, o servidor monta os dados já filtrados pelo alcance da
   pessoa (Meus projetos ou Todos os projetos), confere a permissão "Exportar" e registra a exportação na auditoria.
   Valores em reais nas linhas (o projeto guarda centavos). */
(function () {
  'use strict';
  var nf = new Intl.NumberFormat('pt-BR');
  function R(c) { return c / 100; }
  function soma(a, f) { return a.reduce(function (t, x) { return t + (f ? f(x) : x); }, 0); }
  function chave(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function unicos(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function pct(a, b) { return b ? a / b : 0; }
  function brl(v) { return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }

  /* ---------- derivados do projeto ---------- */
  var DISTRIBUIVEL = /Material Esportivo|Uniformes|Serviços|Identidades/;
  function grupoItem(i) { return /Material Esportivo/.test(i.tipo) ? 'Materiais' : i.tipo === 'Uniformes' ? 'Uniformes' : i.tipo === 'Serviços' ? 'Serviços' : 'Divulgação'; }
  function distribuiveis(p) { return p.itens.filter(function (i) { return DISTRIBUIVEL.test(i.tipo); }); }
  function destinos(p) {
    var d = [];
    p.nucleos.forEach(function (n, i) {
      var t = p.turmas[i]; if (!t) return;
      for (var k = 1; k <= t[4]; k++) d.push({ id: 'n' + n[0] + 't' + k, cidade: n[1], nucleo: n[0], turma: k, mod: t[1], dias: t[2] });
    });
    return d;
  }
  function saidas(p) {
    var l = [];
    try { l = JSON.parse(localStorage.getItem('integra.distribuicao.v2.' + p.id) || '[]') || []; } catch (e) { l = []; }
    var dm = {}; destinos(p).forEach(function (x) { dm[x.id] = x; });
    var im = {}; p.itens.forEach(function (x) { im[x.n] = x; });
    return l.filter(function (s) { return im[s.item] && dm[s.dest]; }).map(function (s) { return { id: s.id, item: im[s.item], dest: dm[s.dest], qtd: s.qtd, data: s.data, obs: s.obs || '' }; });
  }
  function dataBR(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : (iso || ''); }
  function escolhida(it) {
    for (var i = 0; i < it.cot.length; i++) if (it.cot[i].un === it.un && it.cot[i].tot === it.tot) return it.cot[i];
    return null;
  }
  function nomeCurto(s) { return String(s).replace(/\s+–\s+.*$/, ''); }

  var C = function (t, tipo, larg, extra) { var o = { t: t, tipo: tipo || 'texto', larg: larg || 1 }; if (extra) for (var k in extra) o[k] = extra[k]; return o; };
  var OPC_TODOS = [['', 'Todos']];
  function opcoesTipo(p) { return OPC_TODOS.concat(unicos(p.itens.map(function (i) { return i.tipo; })).map(function (t) { return [t, t]; })); }
  var F_Q = { id: 'q', rotulo: 'Buscar', tipo: 'busca' };

  var REL = [
    /* ================= PROJETOS ================= */
    { id: 'proj-ficha', grupo: 'Projetos', titulo: 'Ficha do projeto', desc: 'Dados da proposta, do proponente, valores, público, vigência e abrangência, em uma página.', perm: 'proj',
      build: function (p) {
        var x = p.proposta, pr = x.proponente, el = x.elaborador || {};
        var turmas = soma(p.turmas, function (t) { return t[4]; });
        var L = [['Número da proposta', x.numero], ['Nome do projeto', x.nome], ['Objeto', x.objeto], ['Tipo de parceria', x.tipo_parceria], ['Emenda parlamentar', x.emenda],
          ['Valor de repasse', brl(R(x.repasse))],
          ['GND3 – material de consumo', brl(R(x.gnd3))], ['GND4 – material permanente', brl(R(x.gnd4))],
          ['Proponente', pr.nome + ' (CNPJ ' + pr.cnpj + ')'], ['Dirigente', pr.dirigente], ['Contato do proponente', pr.tel + ' · ' + pr.email],
          ['Elaboração', [el.nome, el.cargo].filter(Boolean).join(', ') + (el.email ? ' · ' + el.email : '')],
          ['Dimensão', x.dimensoes.join(', ')], ['Público-alvo', x.publico_alvo.join(', ') + ' (' + x.idade[0] + ' a ' + x.idade[1] + ' anos)'],
          ['Público direto', nf.format(x.publico_direto) + ' beneficiários'], ['Público indireto', nf.format(x.publico_indireto)],
          ['Vigência', x.meses.est + ' meses de estruturação + ' + x.meses.exe + ' meses de execução (' + x.meses.tot + ' meses)'],
          ['Núcleos / turmas', x.nucleos_declarados + ' núcleos · ' + turmas + ' turmas'], ['Espaços', x.espacos], ['Frequência mínima', x.freq_min + '%'],
          ['Data da planilha de custos', x.planilha.data]];
        return { cols: [C('Campo', 'texto', 1.2), C('Valor', 'texto', 3.6)], rows: L, tot: null };
      } },
    { id: 'proj-local', grupo: 'Projetos', titulo: 'Localidades e IDH', desc: 'Cidades atendidas, com IDH, população e quantidade de núcleos.', perm: 'proj',
      build: function (p) {
        var rows = p.localidades.map(function (l) { return [l[1], l[0], Number(String(l[2]).replace(',', '.')), l[3], l[4], l[5], l[6]]; });
        return { cols: [C('Cidade', 'texto', 2), C('UF', 'texto', 1.6), C('IDH', 'texto', .8), C('Ano IDH', 'texto', .9), C('Habitantes', 'int', 1.2), C('Ano pop.', 'texto', .9), C('Núcleos', 'int', .9)],
          rows: rows.map(function (r) { return [r[0], r[1], String(r[2]).replace('.', ','), String(r[3]), r[4], String(r[5]), r[6]]; }), tot: ['Total', '', '', '', null, '', soma(rows, function (r) { return r[6]; })] };
      } },
    { id: 'proj-nucleos', grupo: 'Projetos', titulo: 'Núcleos e turmas', desc: 'Cada núcleo com localidade, modalidade, dias, turmas e beneficiários.', perm: 'proj',
      filtros: [{ id: 'mod', rotulo: 'Modalidade', opcoes: function (p) { return OPC_TODOS.concat(p.modalidades.map(function (m) { return [m[0], m[0]]; })); } }],
      build: function (p, f) {
        var rows = [];
        p.nucleos.forEach(function (n, i) { var t = p.turmas[i]; if (!t || (f.mod && t[1] !== f.mod)) return; rows.push([n[0], n[1], t[1], t[2], t[4], t[3]]); });
        return { cols: [C('Núcleo', 'int', .8), C('Localidade', 'texto', 1.8), C('Modalidade', 'texto', 1.4), C('Dias', 'texto', 1.6), C('Turmas', 'int', .8), C('Beneficiários', 'int', 1.1)],
          rows: rows, tot: ['Total', '', '', '', soma(rows, function (r) { return r[4]; }), soma(rows, function (r) { return r[5]; })] };
      } },
    { id: 'proj-modal', grupo: 'Projetos', titulo: 'Vagas por modalidade', desc: 'Vagas, turmas e núcleos de cada modalidade, com a participação no total.', perm: 'proj',
      build: function (p) {
        var tv = soma(p.modalidades, function (m) { return m[1]; });
        var rows = p.modalidades.map(function (m) {
          var t = p.turmas.filter(function (x) { return x[1] === m[0]; });
          return [m[0], m[1], pct(m[1], tv), soma(t, function (x) { return x[4]; }), unicos(t.map(function (x) { return x[0]; })).length];
        });
        return { cols: [C('Modalidade', 'texto', 2), C('Vagas', 'int', 1), C('% das vagas', 'pct', 1), C('Turmas', 'int', 1), C('Núcleos', 'int', 1)],
          rows: rows, tot: ['Total', tv, 1, soma(rows, function (r) { return r[3]; }), null] };
      } },
    { id: 'proj-carga', grupo: 'Projetos', titulo: 'Carga horária semanal prevista', desc: 'Horas de aula por semana em cada núcleo e modalidade (turmas × aulas × duração).', perm: 'proj',
      build: function (p) {
        var rows = p.nucleos.map(function (n, i) {
          var t = p.turmas[i]; if (!t) return null;
          return [n[0], n[1], t[1], t[4], t[5], t[6], t[4] * t[5] * t[6] / 60];
        }).filter(Boolean);
        return { cols: [C('Núcleo', 'int', .8), C('Localidade', 'texto', 1.8), C('Modalidade', 'texto', 1.4), C('Turmas', 'int', .8), C('Aulas/sem.', 'int', 1), C('Min./aula', 'int', 1), C('Horas/sem.', 'int', 1)],
          rows: rows, tot: ['Total', '', '', soma(rows, function (r) { return r[3]; }), null, null, soma(rows, function (r) { return r[6]; })] };
      } },
    { id: 'proj-opcoes', grupo: 'Projetos', titulo: 'Opções e eventos do formulário', desc: 'Caixas marcadas no Projeto Técnico Pedagógico (estruturação, aulas, divulgação, identificação) e os eventos previstos.', perm: 'proj',
      filtros: [{ id: 'marc', rotulo: 'Mostrar', opcoes: function () { return [['sim', 'Só as marcadas'], ['', 'Todas']]; }, padrao: 'sim' }],
      build: function (p, f) {
        var rows = [];
        Object.keys(p.opcoes).forEach(function (g) { p.opcoes[g].forEach(function (o) { if (f.marc === 'sim' && !o[1]) return; rows.push([g, o[0], o[1] ? 'Sim' : 'Não']); }); });
        p.eventos.forEach(function (e) {
          if (f.marc === 'sim' && !e.marcado) return;
          rows.push(['Eventos', e.tipo + (e.marcado && e.realizacao ? ' (' + e.realizacao.toLowerCase() + (e.total ? ', ' + e.total + ' eventos' : '') + ')' : ''), e.marcado ? 'Sim' : 'Não']);
        });
        return { cols: [C('Grupo', 'texto', 1.6), C('Opção', 'texto', 3.2), C('Marcada', 'texto', .8)], rows: rows, tot: null };
      } },

    /* ================= DISTRIBUIÇÃO ================= */
    { id: 'dist-saldo', grupo: 'Distribuição', titulo: 'Saldo dos itens distribuíveis', desc: 'Para cada item de materiais, uniformes, serviços e divulgação: total, quanto saiu e o saldo.', perm: 'est',
      filtros: [{ id: 'grupo', rotulo: 'Grupo', opcoes: function () { return [['', 'Todos'], ['Materiais', 'Materiais'], ['Uniformes', 'Uniformes'], ['Serviços', 'Serviços'], ['Divulgação', 'Divulgação']]; } },
                { id: 'sit', rotulo: 'Situação', opcoes: function () { return [['', 'Todas'], ['saldo', 'Com saldo'], ['zerado', 'Saldo zerado'], ['sem', 'Sem nenhuma saída'], ['excedido', 'Excedido (conferir)']]; } }, F_Q],
      build: function (p, f) {
        var s = saidas(p), rows = [];
        distribuiveis(p).forEach(function (i) {
          var d = soma(s.filter(function (x) { return x.item.n === i.n; }), function (x) { return x.qtd; }), sl = i.total_un - d;
          if (f.grupo && grupoItem(i) !== f.grupo) return;
          var sit = sl < 0 ? 'Excedido' : d === 0 ? 'Sem saída' : sl === 0 ? 'Zerado' : 'Parcial';
          if (f.sit === 'saldo' && sl <= 0) return; if (f.sit === 'zerado' && sl !== 0) return; if (f.sit === 'sem' && d !== 0) return; if (f.sit === 'excedido' && sl >= 0) return;
          rows.push([i.n, grupoItem(i), i.item, i.total_un, d, sl, pct(d, i.total_un), sit]);
        });
        return { cols: [C('Nº', 'int', .6), C('Grupo', 'texto', 1.1), C('Item', 'texto', 3), C('Total', 'int', .9), C('Distribuído', 'int', 1.1), C('Saldo', 'int', .9), C('% distrib.', 'pct', 1), C('Situação', 'texto', 1)],
          rows: rows, tot: ['', '', 'Total de unidades', soma(rows, function (r) { return r[3]; }), soma(rows, function (r) { return r[4]; }), soma(rows, function (r) { return r[5]; }), pct(soma(rows, function (r) { return r[4]; }), soma(rows, function (r) { return r[3]; })), ''],
          aviso: rows.some(function (r) { return r[7] === 'Excedido'; }) ? 'Há itens com mais unidades distribuídas do que o total. O sistema real impede isso; confira os dados.' : '' };
      } },
    { id: 'dist-destino', grupo: 'Distribuição', titulo: 'Distribuição por destino', desc: 'O que cada cidade, núcleo e turma recebeu, item por item.', perm: 'est',
      filtros: [{ id: 'cidade', rotulo: 'Cidade', opcoes: function (p) { return OPC_TODOS.concat(unicos(p.nucleos.map(function (n) { return n[1]; })).map(function (c) { return [c, c]; })); } },
                { id: 'grupo', rotulo: 'Grupo', opcoes: function () { return [['', 'Todos'], ['Materiais', 'Materiais'], ['Uniformes', 'Uniformes'], ['Serviços', 'Serviços'], ['Divulgação', 'Divulgação']]; } }, F_Q],
      build: function (p, f) {
        var rows = saidas(p).filter(function (s) { return (!f.cidade || s.dest.cidade === f.cidade) && (!f.grupo || grupoItem(s.item) === f.grupo); })
          .sort(function (a, b) { return a.dest.nucleo - b.dest.nucleo || a.dest.turma - b.dest.turma || a.item.n - b.item.n; })
          .map(function (s) { return [s.dest.cidade, s.dest.nucleo, s.dest.turma, s.dest.mod, grupoItem(s.item), s.item.item, s.qtd]; });
        return { cols: [C('Cidade', 'texto', 1.6), C('Núcleo', 'int', .8), C('Turma', 'int', .8), C('Modalidade', 'texto', 1.2), C('Grupo', 'texto', 1), C('Item', 'texto', 2.6), C('Qtd.', 'int', .8)],
          rows: rows, tot: ['Total', '', '', '', '', '', soma(rows, function (r) { return r[6]; })], vazio: 'Nenhuma saída registrada ainda. Use a tela Distribuição de itens para direcionar itens às turmas.' };
      } },
    { id: 'dist-nucleo', grupo: 'Distribuição', titulo: 'Resumo por núcleo', desc: 'Quantidade de itens diferentes e de unidades enviadas a cada núcleo.', perm: 'est',
      build: function (p) {
        var s = saidas(p);
        var rows = p.nucleos.map(function (n) {
          var x = s.filter(function (y) { return y.dest.nucleo === n[0]; });
          return [n[0], n[1], unicos(x.map(function (y) { return y.item.n; })).length, soma(x, function (y) { return y.qtd; })];
        });
        return { cols: [C('Núcleo', 'int', .8), C('Localidade', 'texto', 2), C('Itens diferentes', 'int', 1.2), C('Unidades enviadas', 'int', 1.3)],
          rows: rows, tot: ['Total', '', null, soma(rows, function (r) { return r[3]; })] };
      } },
    { id: 'dist-hist', grupo: 'Distribuição', titulo: 'Histórico de saídas', desc: 'Todas as saídas na ordem em que ocorreram, com data, item, destino e observação.', perm: 'est',
      build: function (p) {
        var rows = saidas(p).sort(function (a, b) { return String(a.data).localeCompare(String(b.data)) || a.id - b.id; })
          .map(function (s) { return [dataBR(s.data), s.item.item, 'Núcleo ' + s.dest.nucleo + ' · Turma ' + s.dest.turma + ' · ' + s.dest.mod, s.qtd, s.obs]; });
        return { cols: [C('Data', 'texto', .9), C('Item', 'texto', 2.4), C('Destino', 'texto', 2.4), C('Qtd.', 'int', .7), C('Observação', 'texto', 1.8)],
          rows: rows, tot: null, vazio: 'Nenhuma saída registrada ainda.' };
      } },

    /* ================= FINANCEIRO ================= */
    { id: 'fin-tipo', grupo: 'Financeiro', titulo: 'Orçamento por tipo de despesa', desc: 'Quanto do repasse vai para cada tipo (recursos humanos, tributos, materiais, uniformes, serviços…).', perm: 'fin',
      build: function (p) {
        var tot = soma(p.itens, function (i) { return i.tot; });
        var rows = unicos(p.itens.map(function (i) { return i.tipo; })).map(function (t) {
          var x = p.itens.filter(function (i) { return i.tipo === t; }), v = soma(x, function (i) { return i.tot; });
          return [t, x.length, R(v), pct(v, tot)];
        }).sort(function (a, b) { return b[2] - a[2]; });
        return { cols: [C('Tipo', 'texto', 2.4), C('Itens', 'int', .8), C('Valor', 'moeda', 1.4), C('% do repasse', 'pct', 1.1)], rows: rows, tot: ['Total', p.itens.length, R(tot), 1] };
      } },
    { id: 'fin-itens', grupo: 'Financeiro', titulo: 'Itens do orçamento', desc: 'Todos os itens da planilha de custos com quantidade, valores e fornecedor da cotação escolhida.', perm: 'fin',
      filtros: [{ id: 'tipo', rotulo: 'Tipo', opcoes: opcoesTipo }, F_Q],
      build: function (p, f) {
        var rows = p.itens.filter(function (i) { return !f.tipo || i.tipo === f.tipo; }).map(function (i) {
          var e = escolhida(i); return [i.n, i.tipo, i.item, i.total_un, R(i.un), R(i.tot), e ? nomeCurto(e.empresa) : ''];
        });
        return { cols: [C('Nº', 'int', .6), C('Tipo', 'texto', 1.3), C('Item', 'texto', 2.6), C('Qtd. total', 'int', 1), C('Unitário', 'moeda', 1.1), C('Total', 'moeda', 1.3), C('Fornecedor escolhido', 'texto', 2)],
          rows: rows, tot: ['', '', 'Total', null, null, soma(rows, function (r) { return r[5]; }), ''] };
      } },
    { id: 'fin-cot', grupo: 'Financeiro', titulo: 'Comparativo de cotações', desc: 'As três cotações de cada item, a escolhida, a menor e a economia em relação à mais cara.', perm: 'fin',
      filtros: [{ id: 'tipo', rotulo: 'Tipo', opcoes: opcoesTipo },
                { id: 'sit', rotulo: 'Situação', opcoes: function () { return [['', 'Todas'], ['maior', 'Escolhida não é a menor'], ['igual', 'Escolhida é a menor']]; } }, F_Q],
      build: function (p, f) {
        var rows = [];
        p.itens.forEach(function (i) {
          if (!i.cot.length || (f.tipo && i.tipo !== f.tipo)) return;
          var tots = i.cot.map(function (c) { return c.tot; }), menor = Math.min.apply(null, tots), maior = Math.max.apply(null, tots), ehMenor = i.tot === menor;
          if (f.sit === 'maior' && ehMenor) return; if (f.sit === 'igual' && !ehMenor) return;
          rows.push([i.n, i.item, R(tots[0] || 0), R(tots[1] || 0), R(tots[2] || 0), R(i.tot), R(menor), R(maior - i.tot), ehMenor ? 'Sim' : 'Não']);
        });
        return { cols: [C('Nº', 'int', .6), C('Item', 'texto', 2.4), C('Cotação 1', 'moeda', 1.1), C('Cotação 2', 'moeda', 1.1), C('Cotação 3', 'moeda', 1.1), C('Escolhida', 'moeda', 1.1), C('Menor', 'moeda', 1.1), C('Economia vs. maior', 'moeda', 1.2), C('É a menor?', 'texto', .9)],
          rows: rows, tot: ['', 'Total', soma(rows, function (r) { return r[2]; }), soma(rows, function (r) { return r[3]; }), soma(rows, function (r) { return r[4]; }), soma(rows, function (r) { return r[5]; }), soma(rows, function (r) { return r[6]; }), soma(rows, function (r) { return r[7]; }), ''] };
      } },
    { id: 'fin-forn', grupo: 'Financeiro', titulo: 'Fornecedores cotados', desc: 'Empresas que aparecem nas cotações, quantas vezes cotaram, quantos itens ganharam e o valor escolhido.', perm: 'fin',
      build: function (p) {
        var m = {};
        p.itens.forEach(function (i) {
          var e = escolhida(i);
          i.cot.forEach(function (c) {
            var k = c.cnpj; m[k] = m[k] || { nome: nomeCurto(c.empresa), cnpj: c.cnpj, ok: c.cnpj_ok, cot: 0, ganhos: 0, valor: 0 };
            m[k].cot++; if (e && e.cnpj === c.cnpj) { m[k].ganhos++; m[k].valor += i.tot; }
          });
        });
        var rows = Object.keys(m).map(function (k) { var x = m[k]; return [x.nome, x.cnpj, x.ok ? 'Sim' : 'Não', x.cot, x.ganhos, R(x.valor)]; }).sort(function (a, b) { return b[5] - a[5]; });
        return { cols: [C('Empresa', 'texto', 2.6), C('CNPJ', 'texto', 1.5), C('CNPJ válido', 'texto', .9), C('Cotações', 'int', .9), C('Itens escolhidos', 'int', 1.1), C('Valor escolhido', 'moeda', 1.4)],
          rows: rows, tot: ['Total', '', '', soma(rows, function (r) { return r[3]; }), soma(rows, function (r) { return r[4]; }), soma(rows, function (r) { return r[5]; })] };
      } },
    { id: 'fin-gnd', grupo: 'Financeiro', titulo: 'Repasse e fechamento da planilha', desc: 'Valor do repasse por natureza (GND3 e GND4), total gasto na planilha e sobra.', perm: 'fin',
      build: function (p) {
        var x = p.proposta, gasto = soma(p.itens, function (i) { return i.tot; });
        var rows = [['GND3 – material de consumo', R(x.gnd3)], ['GND4 – material permanente', R(x.gnd4)], ['Valor total da emenda (repasse)', R(x.repasse)], ['Total gasto na planilha (soma dos itens)', R(gasto)], ['Sobra (repasse − gasto)', R(x.repasse - gasto)]];
        return { cols: [C('Descrição', 'texto', 3), C('Valor', 'moeda', 1.4)], rows: rows, tot: null };
      } },
    { id: 'fin-benef', grupo: 'Financeiro', titulo: 'Custo por beneficiário', desc: 'Valor de cada tipo de despesa dividido pelo público direto do projeto.', perm: 'fin',
      build: function (p) {
        var b = p.proposta.publico_direto, tot = soma(p.itens, function (i) { return i.tot; });
        var rows = unicos(p.itens.map(function (i) { return i.tipo; })).map(function (t) {
          var v = soma(p.itens.filter(function (i) { return i.tipo === t; }), function (i) { return i.tot; }); return [t, R(v), R(v / b)];
        }).sort(function (a, c) { return c[1] - a[1]; });
        return { cols: [C('Tipo', 'texto', 2.4), C('Valor', 'moeda', 1.4), C('Por beneficiário', 'moeda', 1.4)], rows: rows, tot: ['Total (' + nf.format(b) + ' beneficiários)', R(tot), R(tot / b)] };
      } },
    { id: 'fin-alertas', grupo: 'Financeiro', titulo: 'Conferências e alertas da planilha', desc: 'Pontos de atenção da importação: CNPJs inválidos nas cotações, itens sem a menor cotação e fechamento dos valores.', perm: 'fin',
      build: function (p) {
        var rows = [], gasto = soma(p.itens, function (i) { return i.tot; });
        rows.push([p.proposta.repasse === gasto ? 'OK' : 'Erro', 'Fechamento', 'Soma dos itens ' + (p.proposta.repasse === gasto ? 'igual' : 'diferente do') + ' repasse']);
        p.itens.forEach(function (i) {
          i.cot.forEach(function (c) { if (!c.cnpj_ok) rows.push(['Alerta', 'Item ' + i.n + ' – ' + i.item, 'CNPJ inválido na cotação de ' + nomeCurto(c.empresa) + ' (' + c.cnpj + ')']); });
          if (i.cot.length) { var menor = Math.min.apply(null, i.cot.map(function (c) { return c.tot; })); if (i.tot > menor) rows.push(['Alerta', 'Item ' + i.n + ' – ' + i.item, 'A cotação escolhida não é a menor']); }
          if (!i.cot.length) rows.push(['Aviso', 'Item ' + i.n + ' – ' + i.item, 'Item sem cotações na planilha']);
        });
        if (!p.proposta.proponente.cnpj) rows.push(['Erro', 'Proponente', 'CNPJ ausente']);
        return { cols: [C('Nível', 'texto', .8), C('Onde', 'texto', 2.4), C('O que foi encontrado', 'texto', 3.4)], rows: rows, tot: null };
      } },

    /* ================= RH ================= */
    { id: 'rh-quadro', grupo: 'RH', titulo: 'Quadro de cargos previsto', desc: 'Cargos, carga horária, quantidade, meses e custo previsto (remuneração, encargos e ticket).', perm: 'rh',
      build: function (p) {
        var im = {}; p.itens.forEach(function (i) { im[i.n] = i; });
        var tot = soma(p.itens, function (i) { return i.tot; });
        var rows = p.cargos.map(function (c) {
          var rem = soma(c.itens, function (n) { return im[n] ? im[n].tot : 0; }), tk = soma(c.tickets, function (n) { return im[n] ? im[n].tot : 0; });
          return [c.cargo, c.tipo, c.carga, c.qtd, c.meses, R(rem), R(tk), R(rem + tk), pct(rem + tk, tot)];
        });
        return { cols: [C('Cargo', 'texto', 2), C('Tipo', 'texto', 1.5), C('Carga (h/sem.)', 'int', 1), C('Qtd.', 'int', .7), C('Meses', 'int', .7), C('Remun. + encargos', 'moeda', 1.4), C('Ticket', 'moeda', 1.1), C('Total', 'moeda', 1.3), C('% do repasse', 'pct', 1)],
          rows: rows, tot: ['Total', '', null, soma(rows, function (r) { return r[3]; }), null, soma(rows, function (r) { return r[5]; }), soma(rows, function (r) { return r[6]; }), soma(rows, function (r) { return r[7]; }), soma(rows, function (r) { return r[8]; })] };
      } },
    { id: 'rh-tipo', grupo: 'RH', titulo: 'Custo de RH por tipo de cargo', desc: 'Pessoas previstas e custo agrupados por tipo de cargo (coordenação, professores, monitores…).', perm: 'rh',
      build: function (p) {
        var im = {}; p.itens.forEach(function (i) { im[i.n] = i; });
        var tot = soma(p.itens, function (i) { return i.tot; }), m = {};
        p.cargos.forEach(function (c) {
          var v = soma(c.itens.concat(c.tickets), function (n) { return im[n] ? im[n].tot : 0; });
          m[c.tipo] = m[c.tipo] || { q: 0, v: 0 }; m[c.tipo].q += c.qtd; m[c.tipo].v += v;
        });
        var rows = Object.keys(m).map(function (t) { return [t, m[t].q, R(m[t].v), pct(m[t].v, tot)]; }).sort(function (a, b) { return b[2] - a[2]; });
        return { cols: [C('Tipo de cargo', 'texto', 2.4), C('Pessoas previstas', 'int', 1.2), C('Custo', 'moeda', 1.4), C('% do repasse', 'pct', 1.1)], rows: rows, tot: ['Total', soma(rows, function (r) { return r[1]; }), soma(rows, function (r) { return r[2]; }), soma(rows, function (r) { return r[3]; })] };
      } },
    { id: 'rh-carga', grupo: 'RH', titulo: 'Horas semanais previstas da equipe', desc: 'Horas por semana de cada cargo (carga × quantidade) e total da equipe.', perm: 'rh',
      build: function (p) {
        var rows = p.cargos.map(function (c) { return [c.cargo, c.carga, c.qtd, c.carga * c.qtd]; });
        return { cols: [C('Cargo', 'texto', 2.4), C('Carga individual (h/sem.)', 'int', 1.4), C('Qtd.', 'int', .8), C('Horas/semana', 'int', 1.1)], rows: rows, tot: ['Total', null, soma(rows, function (r) { return r[2]; }), soma(rows, function (r) { return r[3]; })] };
      } }
  ];

  var GRUPOS = [
    { id: 'Projetos', desc: 'Dados do projeto importado: ficha, localidades, núcleos, turmas, vagas e carga horária.' },
    { id: 'Distribuição', desc: 'Saldo e saídas de materiais, uniformes, serviços e divulgação por cidade, núcleo e turma.' },
    { id: 'Financeiro', desc: 'Orçamento, cotações, fornecedores, custos e conferências da planilha.' },
    { id: 'RH', desc: 'Quadro de cargos previsto e custo de pessoal.' }
  ];
  /* Quem vê cada grupo e quem pode exportar (demonstração; no sistema real vem da matriz de permissões). */
  var PERFIS = {
    'Administrador do Sistema': { ver: ['proj', 'est', 'fin', 'rh'], exportar: true },
    'Coordenação de Projetos': { ver: ['proj', 'est', 'rh'], exportar: true },
    'Equipe de Projetos': { ver: ['proj', 'est'], exportar: true },
    'Financeiro': { ver: ['fin', 'rh'], exportar: true },
    'Visualização Geral': { ver: ['proj'], exportar: false }
  };

  window.INT_REL = {
    lista: REL, grupos: GRUPOS, perfis: PERFIS,
    porId: function (id) { return REL.filter(function (r) { return r.id === id; })[0]; },
    chave: chave
  };
})();
