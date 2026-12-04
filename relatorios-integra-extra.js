/* INTEGRA - relatórios adicionais (extra). Carregado DEPOIS de relatorios-integra.js e só acrescenta relatórios à lista
   (INT_REL.lista); não altera nenhum dos 20 relatórios originais. Mesmo contrato: build(p, f) devolve
   { cols, rows, tot, vazio, aviso }, usado pela tela e pela exportação em PDF e XLSX. Valores em reais nas linhas. */
(function () {
  'use strict';
  var API = window.INT_REL; if (!API) return;
  var nf = new Intl.NumberFormat('pt-BR');
  function R(c) { return c / 100; }
  function soma(a, f) { return a.reduce(function (t, x) { return t + (f ? f(x) : x); }, 0); }
  function chave(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function unicos(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  function pct(a, b) { return b ? a / b : 0; }
  function div(a, b) { return b ? a / b : 0; }
  function dataBR(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : (iso || ''); }
  function nomeCurto(s) { return String(s).replace(/\s+–\s+.*$/, ''); }
  function cid(s) { return String(s).replace(/\/[A-Z]{2}$/, ''); }
  function idh(s) { return Number(String(s).replace(',', '.')); }
  function escolhida(it) { for (var i = 0; i < it.cot.length; i++) if (it.cot[i].un === it.un && it.cot[i].tot === it.tot) return it.cot[i]; return null; }
  var C = function (t, tipo, larg) { return { t: t, tipo: tipo || 'texto', larg: larg || 1 }; };
  var TODOS = [['', 'Todos']];
  var F_Q = { id: 'q', rotulo: 'Buscar', tipo: 'busca' };

  var DISTRIBUIVEL = /Material Esportivo|Uniformes|Serviços|Identidades/;
  function grupoItem(i) { return /Material Esportivo/.test(i.tipo) ? 'Materiais' : i.tipo === 'Uniformes' ? 'Uniformes' : i.tipo === 'Serviços' ? 'Serviços' : 'Divulgação'; }
  function distribuiveis(p) { return p.itens.filter(function (i) { return DISTRIBUIVEL.test(i.tipo); }); }
  function destinos(p) {
    var d = [];
    p.nucleos.forEach(function (n, i) {
      var t = p.turmas[i]; if (!t) return;
      for (var k = 1; k <= t[4]; k++) d.push({ id: 'n' + n[0] + 't' + k, cidade: cid(n[1]), nucleo: n[0], turma: k, mod: t[1], dias: t[2], vagas: Math.floor(t[3] / t[4]) });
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
  function horasNucleo(p, i) { var t = p.turmas[i]; return t ? t[4] * t[5] * t[6] / 60 : 0; }
  function horasTotal(p) { var h = 0; p.nucleos.forEach(function (n, i) { h += horasNucleo(p, i); }); return h; }
  function itemMap(p) { var m = {}; p.itens.forEach(function (i) { m[i.n] = i; }); return m; }
  var GRUPOS_DIST = [['', 'Todos'], ['Materiais', 'Materiais'], ['Uniformes', 'Uniformes'], ['Serviços', 'Serviços'], ['Divulgação', 'Divulgação']];
  function opcoesNucleo(p) { return TODOS.concat(p.nucleos.map(function (n) { return [String(n[0]), 'Núcleo ' + n[0] + ' – ' + cid(n[1])]; })); }
  function opcoesTipo(p) { return TODOS.concat(unicos(p.itens.map(function (i) { return i.tipo; })).map(function (t) { return [t, t]; })); }
  function pessoal(i) { return i.tipo === 'Recursos Humanos' || i.tipo === 'Tributo'; }
  var DIAS = ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo'];
  var DIAS_ROT = { segunda: 'Segunda-feira', terca: 'Terça-feira', quarta: 'Quarta-feira', quinta: 'Quinta-feira', sexta: 'Sexta-feira', sabado: 'Sábado', domingo: 'Domingo' };
  function diasDe(txt) { var c = chave(txt); return DIAS.filter(function (d) { return c.indexOf(d) >= 0; }); }

  var NOVOS = [
    /* ================= PROJETOS ================= */
    { id: 'proj-indicadores', grupo: 'Projetos', titulo: 'Indicadores-chave do projeto', desc: 'Painel em tabela com os números principais: valor, beneficiários, núcleos, turmas, horas e custos médios.', perm: 'proj',
      build: function (p) {
        var x = p.proposta, tur = soma(p.turmas, function (t) { return t[4]; }), h = horasTotal(p);
        var cidades = unicos(p.nucleos.map(function (n) { return cid(n[1]); })).length;
        var L = [['Valor de repasse', R(x.repasse), 'moeda'], ['Beneficiários diretos (vagas)', x.publico_direto, 'int'], ['Beneficiários indiretos', x.publico_indireto, 'int'],
          ['Cidades atendidas', cidades, 'int'], ['Núcleos', p.nucleos.length, 'int'], ['Turmas', tur, 'int'], ['Modalidades', p.modalidades.length, 'int'],
          ['Vagas por turma (média)', div(x.publico_direto, tur), 'dec'], ['Horas de aula por semana (total)', h, 'dec'],
          ['Vigência (meses)', x.meses.tot, 'int'], ['Itens no orçamento', p.itens.length, 'int'], ['Cargos previstos (tipos)', p.cargos.length, 'int'],
          ['Pessoas previstas na equipe', soma(p.cargos, function (c) { return c.qtd; }), 'int'],
          ['Custo por beneficiário direto', R(div(x.repasse, x.publico_direto)), 'moeda'], ['Custo por núcleo', R(div(x.repasse, p.nucleos.length)), 'moeda'], ['Custo por turma', R(div(x.repasse, tur)), 'moeda'],
          ['Frequência mínima exigida', x.freq_min / 100, 'pct']];
        var rows = L.map(function (l) { return [l[0], l[2] === 'dec' ? nf.format(Math.round(l[1] * 100) / 100) : l[2] === 'int' ? nf.format(l[1]) : l[1], l[2]]; });
        rows = rows.map(function (r) { return [r[0], r[2] === 'moeda' ? r[1].toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : r[2] === 'pct' ? Math.round(r[1] * 100) + '%' : String(r[1])]; });
        return { cols: [C('Indicador', 'texto', 2.4), C('Valor', 'texto', 1.6)], rows: rows, tot: null };
      } },
    { id: 'proj-cidades', grupo: 'Projetos', titulo: 'Resumo por cidade', desc: 'Para cada cidade: núcleos, turmas, vagas, habitantes, IDH e vagas por 10 mil habitantes.', perm: 'proj',
      build: function (p) {
        var rows = unicos(p.nucleos.map(function (n) { return cid(n[1]); })).map(function (c) {
          var idx = []; p.nucleos.forEach(function (n, i) { if (cid(n[1]) === c) idx.push(i); });
          var loc = p.localidades.filter(function (l) { return l[1] === c; })[0];
          var vagas = soma(idx, function (i) { return p.turmas[i] ? p.turmas[i][3] : 0; }), hab = loc ? loc[4] : 0;
          return [c, idx.length, soma(idx, function (i) { return p.turmas[i] ? p.turmas[i][4] : 0; }), vagas, hab, loc ? String(loc[2]) : '', hab ? vagas / hab * 10000 : 0];
        });
        return { cols: [C('Cidade', 'texto', 2), C('Núcleos', 'int', .8), C('Turmas', 'int', .8), C('Vagas', 'int', .8), C('Habitantes', 'int', 1.2), C('IDH', 'texto', .7), C('Vagas / 10 mil hab.', 'dec', 1.3)],
          rows: rows, tot: ['Total', soma(rows, function (r) { return r[1]; }), soma(rows, function (r) { return r[2]; }), soma(rows, function (r) { return r[3]; }), null, '', null] };
      } },
    { id: 'proj-turmas', grupo: 'Projetos', titulo: 'Lista de turmas', desc: 'Cada turma individualmente: núcleo, cidade, modalidade, dias, vagas e carga horária semanal.', perm: 'proj',
      filtros: [{ id: 'nucleo', rotulo: 'Núcleo', opcoes: opcoesNucleo }, { id: 'mod', rotulo: 'Modalidade', opcoes: function (p) { return TODOS.concat(p.modalidades.map(function (m) { return [m[0], m[0]]; })); } }, F_Q],
      build: function (p, f) {
        var rows = [];
        p.nucleos.forEach(function (n, i) {
          var t = p.turmas[i]; if (!t || (f.nucleo && String(n[0]) !== f.nucleo) || (f.mod && t[1] !== f.mod)) return;
          for (var k = 1; k <= t[4]; k++) rows.push([n[0], cid(n[1]), k, t[1], t[2], Math.floor(t[3] / t[4]), t[5], t[6], t[5] * t[6] / 60]);
        });
        return { cols: [C('Núcleo', 'int', .7), C('Cidade', 'texto', 1.5), C('Turma', 'int', .7), C('Modalidade', 'texto', 1.2), C('Dias', 'texto', 1.5), C('Vagas', 'int', .7), C('Aulas/sem.', 'int', .9), C('Min./aula', 'int', .9), C('Horas/sem.', 'dec', .9)],
          rows: rows, tot: ['Total', '', rows.length, '', '', soma(rows, function (r) { return r[5]; }), null, null, soma(rows, function (r) { return r[8]; })] };
      } },
    { id: 'proj-dias', grupo: 'Projetos', titulo: 'Turmas por dia da semana', desc: 'Quantas turmas e vagas acontecem em cada dia da semana, para planejar espaços e equipe.', perm: 'proj',
      build: function (p) {
        var m = {}; DIAS.forEach(function (d) { m[d] = { t: 0, v: 0, n: [] }; });
        p.nucleos.forEach(function (n, i) { var t = p.turmas[i]; if (!t) return; diasDe(t[2]).forEach(function (d) { m[d].t += t[4]; m[d].v += t[3]; if (m[d].n.indexOf(n[0]) < 0) m[d].n.push(n[0]); }); });
        var rows = DIAS.filter(function (d) { return m[d].t; }).map(function (d) { return [DIAS_ROT[d], m[d].n.length, m[d].t, m[d].v]; });
        return { cols: [C('Dia', 'texto', 2), C('Núcleos com aula', 'int', 1.2), C('Turmas', 'int', 1), C('Vagas', 'int', 1)], rows: rows, tot: null,
          aviso: 'Cada turma conta em todos os dias em que tem aula (ex.: segunda e quarta conta nos dois); por isso as colunas não somam o total do projeto.' };
      } },
    { id: 'proj-matriz', grupo: 'Projetos', titulo: 'Vagas por núcleo e modalidade', desc: 'Quadro cruzado: núcleos nas linhas e modalidades nas colunas, com o total de vagas.', perm: 'proj',
      build: function (p) {
        var mods = p.modalidades.map(function (m) { return m[0]; });
        var rows = p.nucleos.map(function (n, i) { var t = p.turmas[i]; return [n[0], cid(n[1])].concat(mods.map(function (m) { return t && t[1] === m ? t[3] : 0; })).concat([t ? t[3] : 0]); });
        var cols = [C('Núcleo', 'int', .7), C('Cidade', 'texto', 1.6)].concat(mods.map(function (m) { return C(m, 'int', 1); })).concat([C('Total', 'int', 1)]);
        return { cols: cols, rows: rows, tot: ['Total', ''].concat(mods.map(function (m, k) { return soma(rows, function (r) { return r[2 + k]; }); })).concat([soma(rows, function (r) { return r[r.length - 1]; })]) };
      } },
    { id: 'proj-vagas-nucleo', grupo: 'Projetos', titulo: 'Vagas por núcleo', desc: 'Vagas, turmas e vagas por turma de cada núcleo, com a participação no total do projeto.', perm: 'proj',
      build: function (p) {
        var tv = soma(p.turmas, function (t) { return t[3]; });
        var rows = p.nucleos.map(function (n, i) { var t = p.turmas[i]; return t ? [n[0], cid(n[1]), t[1], t[4], t[3], div(t[3], t[4]), pct(t[3], tv)] : null; }).filter(Boolean).sort(function (a, b) { return b[4] - a[4] || a[0] - b[0]; });
        return { cols: [C('Núcleo', 'int', .7), C('Cidade', 'texto', 1.6), C('Modalidade', 'texto', 1.3), C('Turmas', 'int', .8), C('Vagas', 'int', .8), C('Vagas/turma', 'dec', 1), C('% das vagas', 'pct', 1)],
          rows: rows, tot: ['Total', '', '', soma(rows, function (r) { return r[3]; }), tv, div(tv, soma(rows, function (r) { return r[3]; })), 1] };
      } },
    { id: 'proj-modal-carga', grupo: 'Projetos', titulo: 'Carga horária por modalidade', desc: 'Horas por semana de cada modalidade e estimativa de horas de aula na execução.', perm: 'proj',
      build: function (p) {
        var sem = p.proposta.meses.exe * 52 / 12;
        var rows = p.modalidades.map(function (m) {
          var h = 0, t = 0; p.nucleos.forEach(function (n, i) { if (p.turmas[i] && p.turmas[i][1] === m[0]) { h += horasNucleo(p, i); t += p.turmas[i][4]; } });
          return [m[0], t, m[1], h, h * sem];
        });
        return { cols: [C('Modalidade', 'texto', 2), C('Turmas', 'int', .9), C('Vagas', 'int', .9), C('Horas/semana', 'dec', 1.2), C('Horas na execução (estimativa)', 'int', 1.8)],
          rows: rows, tot: ['Total', soma(rows, function (r) { return r[1]; }), soma(rows, function (r) { return r[2]; }), soma(rows, function (r) { return r[3]; }), soma(rows, function (r) { return r[4]; })],
          aviso: 'Estimativa: horas por semana × ' + p.proposta.meses.exe + ' meses de execução × 52 ÷ 12 semanas, sem descontar feriados.' };
      } },
    { id: 'proj-idh', grupo: 'Projetos', titulo: 'Ranking das cidades por IDH', desc: 'Cidades ordenadas pelo IDH, com faixa de desenvolvimento, habitantes e vagas oferecidas.', perm: 'proj',
      build: function (p) {
        var rows = p.localidades.map(function (l) {
          var v = idh(l[2]), faixa = v >= .8 ? 'Muito alto' : v >= .7 ? 'Alto' : v >= .55 ? 'Médio' : 'Baixo';
          var vagas = soma(p.nucleos.map(function (n, i) { return cid(n[1]) === l[1] ? (p.turmas[i] ? p.turmas[i][3] : 0) : 0; }));
          return [l[1], v.toFixed(3).replace('.', ','), faixa, l[4], vagas];
        }).sort(function (a, b) { return Number(b[1].replace(',', '.')) - Number(a[1].replace(',', '.')); });
        return { cols: [C('Cidade', 'texto', 2), C('IDH', 'texto', .8), C('Faixa', 'texto', 1.1), C('Habitantes', 'int', 1.2), C('Vagas no projeto', 'int', 1.2)], rows: rows,
          tot: ['Total', '', '', soma(rows, function (r) { return r[3]; }), soma(rows, function (r) { return r[4]; })] };
      } },
    { id: 'proj-vigencia', grupo: 'Projetos', titulo: 'Vigência e fases', desc: 'Duração da estruturação, da execução e do projeto, e a data da planilha de custos.', perm: 'proj',
      build: function (p) {
        var m = p.proposta.meses, t = m.tot;
        var rows = [['Estruturação', m.est, pct(m.est, t)], ['Execução', m.exe, pct(m.exe, t)]];
        return { cols: [C('Fase', 'texto', 2), C('Meses', 'int', 1), C('% da vigência', 'pct', 1.2)], rows: rows, tot: ['Vigência total', t, 1],
          aviso: 'Planilha de custos de ' + p.proposta.planilha.data + '. As datas reais de início e término dependem da assinatura do termo.' };
      } },
    { id: 'proj-completude', grupo: 'Projetos', titulo: 'Completude do cadastro', desc: 'Confere se os campos principais do projeto estão preenchidos e aponta o que falta.', perm: 'proj',
      build: function (p) {
        var x = p.proposta, pr = x.proponente || {}, el = x.elaborador || {};
        var L = [['Número da proposta', x.numero], ['Nome do projeto', x.nome], ['Objeto', x.objeto], ['Tipo de parceria', x.tipo_parceria], ['Emenda parlamentar', x.emenda], ['Valor de repasse', x.repasse],
          ['Proponente (nome)', pr.nome], ['Proponente (CNPJ)', pr.cnpj], ['Dirigente', pr.dirigente], ['Telefone do proponente', pr.tel], ['E-mail do proponente', pr.email],
          ['Elaborador (nome)', el.nome], ['Elaborador (e-mail)', el.email], ['Público-alvo', (x.publico_alvo || []).length], ['Faixa etária', x.idade && x.idade.length], ['Público direto', x.publico_direto],
          ['Vigência', x.meses && x.meses.tot], ['Localidades', p.localidades.length], ['Modalidades', p.modalidades.length], ['Núcleos', p.nucleos.length], ['Turmas', p.turmas.length],
          ['Itens do orçamento', p.itens.length], ['Cargos', p.cargos.length]];
        var rows = L.map(function (l) { var ok = !!(l[1] && String(l[1]).trim && String(l[1]).trim() !== '' || (typeof l[1] === 'number' && l[1] > 0)); return [l[0], ok ? 'Preenchido' : 'Falta preencher']; });
        var falta = rows.filter(function (r) { return r[1] !== 'Preenchido'; }).length;
        return { cols: [C('Campo', 'texto', 2.4), C('Situação', 'texto', 1.4)], rows: rows, tot: ['Pendentes', String(falta)], aviso: falta ? falta + ' campo(s) sem preenchimento.' : '' };
      } },

    /* ================= DISTRIBUIÇÃO ================= */
    { id: 'dist-grupo', grupo: 'Distribuição', titulo: 'Resumo por grupo de itens', desc: 'Materiais, uniformes, serviços e divulgação: itens, unidades, distribuído, saldo e valor do orçamento.', perm: 'est',
      build: function (p) {
        var s = saidas(p), rows = ['Materiais', 'Uniformes', 'Serviços', 'Divulgação'].map(function (g) {
          var it = distribuiveis(p).filter(function (i) { return grupoItem(i) === g; }), tot = soma(it, function (i) { return i.total_un; });
          var d = soma(s.filter(function (x) { return grupoItem(x.item) === g; }), function (x) { return x.qtd; });
          return [g, it.length, tot, d, tot - d, pct(d, tot), R(soma(it, function (i) { return i.tot; }))];
        });
        return { cols: [C('Grupo', 'texto', 1.6), C('Itens', 'int', .8), C('Unidades', 'int', 1), C('Distribuído', 'int', 1.1), C('Saldo', 'int', 1), C('% distrib.', 'pct', 1), C('Valor no orçamento', 'moeda', 1.5)],
          rows: rows, tot: ['Total', soma(rows, function (r) { return r[1]; }), soma(rows, function (r) { return r[2]; }), soma(rows, function (r) { return r[3]; }), soma(rows, function (r) { return r[4]; }), pct(soma(rows, function (r) { return r[3]; }), soma(rows, function (r) { return r[2]; })), soma(rows, function (r) { return r[6]; })] };
      } },
    { id: 'dist-turma', grupo: 'Distribuição', titulo: 'Extrato por turma', desc: 'Folha de cada turma com tudo o que recebeu, item por item, para conferência e assinatura.', perm: 'est',
      filtros: [{ id: 'nucleo', rotulo: 'Núcleo', opcoes: opcoesNucleo }, { id: 'grupo', rotulo: 'Grupo', opcoes: function () { return GRUPOS_DIST; } }, F_Q],
      build: function (p, f) {
        var rows = saidas(p).filter(function (s) { return (!f.nucleo || String(s.dest.nucleo) === f.nucleo) && (!f.grupo || grupoItem(s.item) === f.grupo); })
          .sort(function (a, b) { return a.dest.nucleo - b.dest.nucleo || a.dest.turma - b.dest.turma || a.item.n - b.item.n; })
          .map(function (s) { return ['Núcleo ' + s.dest.nucleo + ' · Turma ' + s.dest.turma, s.dest.cidade, s.dest.mod, s.item.item, s.qtd, dataBR(s.data)]; });
        return { cols: [C('Turma', 'texto', 1.6), C('Cidade', 'texto', 1.4), C('Modalidade', 'texto', 1.2), C('Item', 'texto', 2.6), C('Qtd.', 'int', .7), C('Data', 'texto', 1)],
          rows: rows, tot: ['Total', '', '', '', soma(rows, function (r) { return r[4]; }), ''], vazio: 'Nenhuma saída registrada ainda.' };
      } },
    { id: 'dist-sem-saida', grupo: 'Distribuição', titulo: 'Turmas que ainda não receberam itens', desc: 'Lista as turmas sem nenhuma saída registrada, para não esquecer ninguém.', perm: 'est',
      filtros: [{ id: 'nucleo', rotulo: 'Núcleo', opcoes: opcoesNucleo }],
      build: function (p, f) {
        var com = {}; saidas(p).forEach(function (s) { com[s.dest.id] = 1; });
        var rows = destinos(p).filter(function (d) { return !com[d.id] && (!f.nucleo || String(d.nucleo) === f.nucleo); }).map(function (d) { return [d.nucleo, d.cidade, d.turma, d.mod, d.dias, d.vagas]; });
        return { cols: [C('Núcleo', 'int', .7), C('Cidade', 'texto', 1.6), C('Turma', 'int', .7), C('Modalidade', 'texto', 1.3), C('Dias', 'texto', 1.6), C('Vagas', 'int', .8)],
          rows: rows, tot: ['Turmas sem saída', '', rows.length, '', '', soma(rows, function (r) { return r[5]; })], vazio: 'Todas as turmas já receberam ao menos um item.' };
      } },
    { id: 'dist-modal', grupo: 'Distribuição', titulo: 'Distribuição por modalidade', desc: 'Unidades distribuídas e itens diferentes por modalidade, por grupo de itens.', perm: 'est',
      build: function (p) {
        var s = saidas(p), rows = p.modalidades.map(function (m) {
          var x = s.filter(function (y) { return y.dest.mod === m[0]; });
          return [m[0]].concat(['Materiais', 'Uniformes', 'Serviços', 'Divulgação'].map(function (g) { return soma(x.filter(function (y) { return grupoItem(y.item) === g; }), function (y) { return y.qtd; }); })).concat([soma(x, function (y) { return y.qtd; })]);
        });
        return { cols: [C('Modalidade', 'texto', 1.8), C('Materiais', 'int', 1), C('Uniformes', 'int', 1), C('Serviços', 'int', 1), C('Divulgação', 'int', 1), C('Total', 'int', 1)],
          rows: rows, tot: ['Total'].concat([1, 2, 3, 4, 5].map(function (k) { return soma(rows, function (r) { return r[k]; }); })), vazio: 'Nenhuma saída registrada ainda.' };
      } },
    { id: 'dist-valor', grupo: 'Distribuição', titulo: 'Valor distribuído por núcleo', desc: 'Valor em reais dos itens distribuídos (quantidade × valor unitário) em cada núcleo.', perm: 'est',
      build: function (p) {
        var s = saidas(p), tot = soma(s, function (x) { return x.qtd * x.item.un; });
        var rows = p.nucleos.map(function (n) {
          var x = s.filter(function (y) { return y.dest.nucleo === n[0]; }), v = soma(x, function (y) { return y.qtd * y.item.un; });
          return [n[0], cid(n[1]), soma(x, function (y) { return y.qtd; }), R(v), pct(v, tot)];
        });
        return { cols: [C('Núcleo', 'int', .8), C('Cidade', 'texto', 1.8), C('Unidades', 'int', 1), C('Valor distribuído', 'moeda', 1.5), C('% do valor', 'pct', 1)],
          rows: rows, tot: ['Total', '', soma(rows, function (r) { return r[2]; }), soma(rows, function (r) { return r[3]; }), tot ? 1 : 0], vazio: 'Nenhuma saída registrada ainda.' };
      } },
    { id: 'dist-cron', grupo: 'Distribuição', titulo: 'Saídas por data', desc: 'Quantas saídas e unidades foram registradas em cada dia, em ordem cronológica.', perm: 'est',
      build: function (p) {
        var m = {}; saidas(p).forEach(function (s) { var d = s.data || ''; m[d] = m[d] || { n: 0, q: 0 }; m[d].n++; m[d].q += s.qtd; });
        var rows = Object.keys(m).sort().map(function (d) { return [dataBR(d) || '(sem data)', m[d].n, m[d].q]; });
        return { cols: [C('Data', 'texto', 1.6), C('Saídas', 'int', 1), C('Unidades', 'int', 1)], rows: rows, tot: ['Total', soma(rows, function (r) { return r[1]; }), soma(rows, function (r) { return r[2]; })], vazio: 'Nenhuma saída registrada ainda.' };
      } },
    { id: 'dist-reposicao', grupo: 'Distribuição', titulo: 'Itens com saldo baixo', desc: 'Itens cujo saldo restante está abaixo do limite escolhido, para planejar reposição ou compra.', perm: 'est',
      filtros: [{ id: 'lim', rotulo: 'Saldo de até', opcoes: function () { return [['10', '10% do total'], ['25', '25% do total'], ['50', '50% do total']]; }, padrao: '25' }, { id: 'grupo', rotulo: 'Grupo', opcoes: function () { return GRUPOS_DIST; } }],
      build: function (p, f) {
        var s = saidas(p), lim = Number(f.lim || 25) / 100, rows = [];
        distribuiveis(p).forEach(function (i) {
          if (f.grupo && grupoItem(i) !== f.grupo) return;
          var d = soma(s.filter(function (x) { return x.item.n === i.n; }), function (x) { return x.qtd; }), sl = i.total_un - d;
          if (d > 0 && sl >= 0 && pct(sl, i.total_un) <= lim) rows.push([i.n, grupoItem(i), i.item, i.total_un, d, sl, pct(sl, i.total_un)]);
        });
        rows.sort(function (a, b) { return a[6] - b[6]; });
        return { cols: [C('Nº', 'int', .6), C('Grupo', 'texto', 1.1), C('Item', 'texto', 3), C('Total', 'int', .9), C('Distribuído', 'int', 1.1), C('Saldo', 'int', .9), C('% restante', 'pct', 1)], rows: rows, tot: null,
          vazio: 'Nenhum item com saldo abaixo do limite (considera só itens que já tiveram alguma saída).' };
      } },
    { id: 'dist-equilibrio', grupo: 'Distribuição', titulo: 'Equilíbrio entre turmas', desc: 'Unidades recebidas por turma comparadas com a média do projeto, para achar turmas com muito ou pouco.', perm: 'est',
      filtros: [{ id: 'grupo', rotulo: 'Grupo', opcoes: function () { return GRUPOS_DIST; } }],
      build: function (p, f) {
        var s = saidas(p).filter(function (x) { return !f.grupo || grupoItem(x.item) === f.grupo; }), ds = destinos(p), m = {};
        s.forEach(function (x) { m[x.dest.id] = (m[x.dest.id] || 0) + x.qtd; });
        var media = div(soma(ds, function (d) { return m[d.id] || 0; }), ds.length);
        var rows = ds.map(function (d) { var q = m[d.id] || 0; return [d.nucleo, d.cidade, d.turma, d.mod, q, media ? (q - media) / media : 0]; }).sort(function (a, b) { return a[5] - b[5]; });
        return { cols: [C('Núcleo', 'int', .7), C('Cidade', 'texto', 1.6), C('Turma', 'int', .7), C('Modalidade', 'texto', 1.2), C('Unidades recebidas', 'int', 1.3), C('Diferença da média', 'pct', 1.3)],
          rows: rows, tot: ['Média por turma', '', '', '', Math.round(media * 10) / 10, null], vazio: 'Nenhuma saída registrada ainda.' };
      } },
    { id: 'dist-item-nucleo', grupo: 'Distribuição', titulo: 'Itens por núcleo', desc: 'Quadro cruzado: cada item distribuído em cada núcleo, com o total e o saldo.', perm: 'est',
      filtros: [{ id: 'grupo', rotulo: 'Grupo', opcoes: function () { return GRUPOS_DIST; } }, F_Q],
      build: function (p, f) {
        var s = saidas(p), ns = p.nucleos.map(function (n) { return n[0]; }), rows = [];
        distribuiveis(p).forEach(function (i) {
          if (f.grupo && grupoItem(i) !== f.grupo) return;
          var por = ns.map(function (n) { return soma(s.filter(function (x) { return x.item.n === i.n && x.dest.nucleo === n; }), function (x) { return x.qtd; }); }), d = soma(por);
          rows.push([i.item].concat(por).concat([d, i.total_un - d]));
        });
        var cols = [C('Item', 'texto', 3)].concat(ns.map(function (n) { return C('N' + n, 'int', .6); })).concat([C('Total', 'int', .8), C('Saldo', 'int', .8)]);
        return { cols: cols, rows: rows, tot: ['Total'].concat(cols.slice(1).map(function (c, k) { return soma(rows, function (r) { return r[k + 1]; }); })) };
      } },

    /* ================= FINANCEIRO ================= */
    { id: 'fin-curva', grupo: 'Financeiro', titulo: 'Curva ABC do orçamento', desc: 'Itens ordenados do maior para o menor valor, com percentual acumulado e classe A (80%), B (95%) e C.', perm: 'fin',
      filtros: [{ id: 'classe', rotulo: 'Classe', opcoes: function () { return [['', 'Todas'], ['A', 'A – até 80%'], ['B', 'B – até 95%'], ['C', 'C – restante']]; } }],
      build: function (p, f) {
        var tot = soma(p.itens, function (i) { return i.tot; }), ac = 0, rows = [];
        p.itens.slice().sort(function (a, b) { return b.tot - a.tot; }).forEach(function (i, k) {
          var antes = ac; ac += i.tot; var cl = antes / tot < .8 ? 'A' : antes / tot < .95 ? 'B' : 'C';
          if (!f.classe || f.classe === cl) rows.push([k + 1, i.n, i.item, R(i.tot), pct(i.tot, tot), pct(ac, tot), cl]);
        });
        return { cols: [C('Posição', 'int', .8), C('Nº', 'int', .6), C('Item', 'texto', 3), C('Valor', 'moeda', 1.3), C('% do total', 'pct', .9), C('% acumulado', 'pct', 1), C('Classe', 'texto', .7)], rows: rows,
          tot: ['', '', 'Total', soma(rows, function (r) { return r[3]; }), soma(rows, function (r) { return r[4]; }), null, ''] };
      } },
    { id: 'fin-maiores', grupo: 'Financeiro', titulo: 'Maiores itens do orçamento', desc: 'Os itens de maior valor, para focar a análise e a fiscalização onde o dinheiro está.', perm: 'fin',
      filtros: [{ id: 'n', rotulo: 'Mostrar', opcoes: function () { return [['5', '5 maiores'], ['10', '10 maiores'], ['20', '20 maiores']]; }, padrao: '10' }, { id: 'tipo', rotulo: 'Tipo', opcoes: opcoesTipo }],
      build: function (p, f) {
        var tot = soma(p.itens, function (i) { return i.tot; });
        var rows = p.itens.filter(function (i) { return !f.tipo || i.tipo === f.tipo; }).sort(function (a, b) { return b.tot - a.tot; }).slice(0, Number(f.n || 10)).map(function (i, k) { return [k + 1, i.n, i.tipo, i.item, R(i.tot), pct(i.tot, tot)]; });
        return { cols: [C('Posição', 'int', .8), C('Nº', 'int', .6), C('Tipo', 'texto', 1.3), C('Item', 'texto', 2.8), C('Valor', 'moeda', 1.3), C('% do repasse', 'pct', 1)], rows: rows,
          tot: ['', '', '', 'Total', soma(rows, function (r) { return r[4]; }), soma(rows, function (r) { return r[5]; })] };
      } },
    { id: 'fin-sem-cot', grupo: 'Financeiro', titulo: 'Itens sem cotação', desc: 'Itens que usam preço de referência, sem as cotações de fornecedores, com valor e participação.', perm: 'fin',
      filtros: [{ id: 'tipo', rotulo: 'Tipo', opcoes: opcoesTipo }, F_Q],
      build: function (p, f) {
        var tot = soma(p.itens, function (i) { return i.tot; });
        var rows = p.itens.filter(function (i) { return !i.cot.length && (!f.tipo || i.tipo === f.tipo); }).map(function (i) { return [i.n, i.tipo, i.item, i.total_un, R(i.un), R(i.tot), pct(i.tot, tot)]; });
        return { cols: [C('Nº', 'int', .6), C('Tipo', 'texto', 1.3), C('Item', 'texto', 2.6), C('Qtd.', 'int', .8), C('Unitário', 'moeda', 1.1), C('Total', 'moeda', 1.2), C('% do repasse', 'pct', 1)], rows: rows,
          tot: ['', '', 'Total', null, null, soma(rows, function (r) { return r[5]; }), soma(rows, function (r) { return r[6]; })], vazio: 'Todos os itens têm cotação.' };
      } },
    { id: 'fin-media', grupo: 'Financeiro', titulo: 'Preço escolhido × média das cotações', desc: 'Compara o valor escolhido com a média das cotações de cada item e mostra a diferença em reais e em %.', perm: 'fin',
      filtros: [{ id: 'tipo', rotulo: 'Tipo', opcoes: opcoesTipo }, F_Q],
      build: function (p, f) {
        var rows = [];
        p.itens.forEach(function (i) {
          if (!i.cot.length || (f.tipo && i.tipo !== f.tipo)) return;
          var med = soma(i.cot, function (c) { return c.tot; }) / i.cot.length; rows.push([i.n, i.item, R(i.tot), R(med), R(i.tot - med), med ? (i.tot - med) / med : 0]);
        });
        return { cols: [C('Nº', 'int', .6), C('Item', 'texto', 2.8), C('Escolhido', 'moeda', 1.2), C('Média das cotações', 'moeda', 1.4), C('Diferença', 'moeda', 1.2), C('Diferença %', 'pct', 1)], rows: rows,
          tot: ['', 'Total', soma(rows, function (r) { return r[2]; }), soma(rows, function (r) { return r[3]; }), soma(rows, function (r) { return r[4]; }), null] };
      } },
    { id: 'fin-dispersao', grupo: 'Financeiro', titulo: 'Dispersão das cotações', desc: 'Menor, maior e amplitude das cotações de cada item: mostra onde os preços variam muito.', perm: 'fin',
      filtros: [{ id: 'min', rotulo: 'Amplitude mínima', opcoes: function () { return [['0', 'Todas'], ['10', 'Acima de 10%'], ['25', 'Acima de 25%'], ['50', 'Acima de 50%']]; } }, F_Q],
      build: function (p, f) {
        var rows = [], lim = Number(f.min || 0) / 100;
        p.itens.forEach(function (i) {
          if (i.cot.length < 2) return; var t = i.cot.map(function (c) { return c.tot; }), mn = Math.min.apply(null, t), mx = Math.max.apply(null, t), am = mn ? (mx - mn) / mn : 0;
          if (am >= lim) rows.push([i.n, i.item, R(mn), R(mx), R(mx - mn), am]);
        });
        rows.sort(function (a, b) { return b[5] - a[5]; });
        return { cols: [C('Nº', 'int', .6), C('Item', 'texto', 2.8), C('Menor', 'moeda', 1.2), C('Maior', 'moeda', 1.2), C('Diferença', 'moeda', 1.2), C('Amplitude %', 'pct', 1.1)], rows: rows, tot: null };
      } },
    { id: 'fin-faixa', grupo: 'Financeiro', titulo: 'Itens por faixa de valor', desc: 'Quantos itens e quanto dinheiro há em cada faixa de valor total do item.', perm: 'fin',
      build: function (p) {
        var F = [['Até R$ 1.000', 0, 1e5], ['R$ 1.000 a 5.000', 1e5, 5e5], ['R$ 5.000 a 20.000', 5e5, 2e6], ['R$ 20.000 a 100.000', 2e6, 1e7], ['Acima de R$ 100.000', 1e7, Infinity]], tot = soma(p.itens, function (i) { return i.tot; });
        var rows = F.map(function (f) { var x = p.itens.filter(function (i) { return i.tot >= f[1] && i.tot < f[2]; }), v = soma(x, function (i) { return i.tot; }); return [f[0], x.length, R(v), pct(v, tot)]; });
        return { cols: [C('Faixa', 'texto', 2), C('Itens', 'int', .9), C('Valor', 'moeda', 1.4), C('% do repasse', 'pct', 1.1)], rows: rows, tot: ['Total', p.itens.length, R(tot), 1] };
      } },
    { id: 'fin-composicao', grupo: 'Financeiro', titulo: 'Composição do repasse', desc: 'Quanto vai para pessoal (salários e encargos), materiais, serviços e divulgação, e eventos e alimentação.', perm: 'fin',
      build: function (p) {
        var tot = soma(p.itens, function (i) { return i.tot; });
        var G = [['Pessoal (remuneração e tickets)', function (i) { return i.tipo === 'Recursos Humanos'; }], ['Encargos e tributos', function (i) { return i.tipo === 'Tributo'; }],
          ['Materiais e uniformes', function (i) { return /Material Esportivo|Uniformes/.test(i.tipo); }], ['Serviços e divulgação', function (i) { return i.tipo === 'Serviços' || /Identidades/.test(i.tipo); }],
          ['Eventos e alimentação', function (i) { return i.tipo === 'Eventos' || i.tipo === 'Alimentação'; }]];
        var rows = G.map(function (g) { var x = p.itens.filter(g[1]), v = soma(x, function (i) { return i.tot; }); return [g[0], x.length, R(v), pct(v, tot)]; });
        var fora = tot - soma(rows, function (r) { return r[2] * 100; });
        if (Math.abs(fora) > 1) rows.push(['Outros', p.itens.length - soma(rows, function (r) { return r[1]; }), R(fora), pct(fora, tot)]);
        return { cols: [C('Grupo', 'texto', 2.2), C('Itens', 'int', .8), C('Valor', 'moeda', 1.4), C('% do repasse', 'pct', 1.1)], rows: rows, tot: ['Total', p.itens.length, R(tot), 1] };
      } },
    { id: 'fin-indicadores', grupo: 'Financeiro', titulo: 'Indicadores de custo', desc: 'Custo médio por beneficiário, núcleo, turma, mês, hora de aula e pessoa da equipe.', perm: 'fin',
      build: function (p) {
        var x = p.proposta, v = x.repasse, tur = soma(p.turmas, function (t) { return t[4]; }), h = horasTotal(p);
        var horasExe = h * x.meses.exe * 52 / 12, rhv = soma(p.itens.filter(pessoal), function (i) { return i.tot; }), pes = soma(p.cargos, function (c) { return c.qtd; });
        var rows = [['Custo por beneficiário direto', R(div(v, x.publico_direto)), 'Repasse ÷ ' + nf.format(x.publico_direto) + ' vagas'], ['Custo por beneficiário (direto + indireto)', R(div(v, x.publico_direto + x.publico_indireto)), 'Repasse ÷ ' + nf.format(x.publico_direto + x.publico_indireto)],
          ['Custo por núcleo', R(div(v, p.nucleos.length)), 'Repasse ÷ ' + p.nucleos.length + ' núcleos'], ['Custo por turma', R(div(v, tur)), 'Repasse ÷ ' + tur + ' turmas'], ['Custo por mês de vigência', R(div(v, x.meses.tot)), 'Repasse ÷ ' + x.meses.tot + ' meses'],
          ['Custo por hora de aula (estimativa)', R(div(v, horasExe)), 'Repasse ÷ ' + nf.format(Math.round(horasExe)) + ' h de aula na execução'], ['Custo de pessoal por pessoa da equipe', R(div(rhv, pes)), 'Remuneração, encargos e tickets ÷ ' + pes + ' pessoas']];
        return { cols: [C('Indicador', 'texto', 2.4), C('Valor', 'moeda', 1.3), C('Como é calculado', 'texto', 2.6)], rows: rows, tot: null };
      } },
    { id: 'fin-concentracao', grupo: 'Financeiro', titulo: 'Concentração por fornecedor', desc: 'Participação de cada fornecedor no valor total escolhido, com percentual acumulado.', perm: 'fin',
      build: function (p) {
        var m = {}, tot = 0;
        p.itens.forEach(function (i) { var e = escolhida(i); if (!e) return; var k = e.cnpj; m[k] = m[k] || { n: nomeCurto(e.empresa), c: e.cnpj + (e.cnpj_ok ? '' : ' (inválido)'), q: 0, v: 0 }; m[k].q++; m[k].v += i.tot; tot += i.tot; });
        var ac = 0, rows = Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.v - a.v; }).map(function (x) { ac += x.v; return [x.n, x.c, x.q, R(x.v), pct(x.v, tot), pct(ac, tot)]; });
        return { cols: [C('Fornecedor', 'texto', 2.6), C('CNPJ', 'texto', 1.6), C('Itens', 'int', .8), C('Valor', 'moeda', 1.4), C('% do escolhido', 'pct', 1.1), C('% acumulado', 'pct', 1.1)], rows: rows, tot: ['Total', '', soma(rows, function (r) { return r[2]; }), R(tot), 1, null],
          aviso: 'Considera só os itens que têm cotação (o restante usa preço de referência).' };
      } },
    { id: 'fin-cnpj', grupo: 'Financeiro', titulo: 'CNPJ de fornecedores a conferir', desc: 'Itens cujas cotações têm CNPJ inválido ou não conferido, com o fornecedor e o valor envolvido.', perm: 'fin',
      build: function (p) {
        var rows = []; p.itens.forEach(function (i) { i.cot.forEach(function (c) { if (!c.cnpj_ok) rows.push([i.n, i.item, nomeCurto(c.empresa), c.cnpj, R(c.tot)]); }); });
        return { cols: [C('Item nº', 'int', .7), C('Item', 'texto', 2.4), C('Fornecedor', 'texto', 2.2), C('CNPJ', 'texto', 1.5), C('Valor cotado', 'moeda', 1.2)], rows: rows, tot: null, vazio: 'Todos os CNPJ de fornecedores estão válidos.' };
      } },
    { id: 'fin-memoria', grupo: 'Financeiro', titulo: 'Memória de cálculo dos itens', desc: 'Como cada quantidade foi calculada, conforme a planilha de custos.', perm: 'fin',
      filtros: [{ id: 'tipo', rotulo: 'Tipo', opcoes: opcoesTipo }, F_Q],
      build: function (p, f) {
        var rows = p.itens.filter(function (i) { return !f.tipo || i.tipo === f.tipo; }).map(function (i) { return [i.n, i.tipo, i.item, i.memoria || '—', i.total_un, R(i.tot)]; });
        return { cols: [C('Nº', 'int', .6), C('Tipo', 'texto', 1.2), C('Item', 'texto', 2.2), C('Memória de cálculo', 'texto', 3), C('Qtd.', 'int', .7), C('Total', 'moeda', 1.2)], rows: rows, tot: ['', '', '', 'Total', null, soma(rows, function (r) { return r[5]; })] };
      } },
    { id: 'fin-eventos', grupo: 'Financeiro', titulo: 'Eventos e alimentação', desc: 'Itens de eventos e de alimentação com valor, custo por núcleo e custo por beneficiário.', perm: 'fin',
      build: function (p) {
        var x = p.itens.filter(function (i) { return i.tipo === 'Eventos' || i.tipo === 'Alimentação'; }), pd = p.proposta.publico_direto, nu = p.nucleos.length;
        var rows = x.map(function (i) { return [i.n, i.tipo, i.item, i.total_un, R(i.un), R(i.tot), R(div(i.tot, nu)), R(div(i.tot, pd))]; });
        return { cols: [C('Nº', 'int', .6), C('Tipo', 'texto', 1.1), C('Item', 'texto', 2.2), C('Qtd.', 'int', .8), C('Unitário', 'moeda', 1), C('Total', 'moeda', 1.2), C('Por núcleo', 'moeda', 1.1), C('Por beneficiário', 'moeda', 1.2)],
          rows: rows, tot: ['', '', 'Total', null, null, soma(rows, function (r) { return r[5]; }), soma(rows, function (r) { return r[6]; }), soma(rows, function (r) { return r[7]; })], vazio: 'O projeto não tem itens de eventos ou alimentação.' };
      } },

    /* ================= RH ================= */
    { id: 'rh-mensal', grupo: 'RH', titulo: 'Custo mensal por cargo', desc: 'Custo mensal previsto de cada cargo (remuneração + encargos) e por pessoa.', perm: 'rh',
      build: function (p) {
        var im = itemMap(p), rows = p.cargos.map(function (c) {
          var v = soma(c.itens, function (n) { return im[n] ? im[n].tot : 0; }), mes = div(v, c.meses);
          return [c.cargo, c.qtd, c.meses, R(mes), R(div(mes, c.qtd))];
        });
        return { cols: [C('Cargo', 'texto', 2.2), C('Qtd.', 'int', .7), C('Meses', 'int', .7), C('Custo mensal do cargo', 'moeda', 1.5), C('Custo mensal por pessoa', 'moeda', 1.5)], rows: rows,
          tot: ['Total mensal', soma(rows, function (r) { return r[1]; }), null, soma(rows, function (r) { return r[3]; }), null], aviso: 'Soma dos custos mensais de todos os cargos quando todos estão em atividade; cargos com menos meses saem antes.' };
      } },
    { id: 'rh-encargos', grupo: 'RH', titulo: 'Encargos sobre a remuneração', desc: 'Para cada cargo: remuneração, encargos e o percentual que os encargos representam.', perm: 'rh',
      build: function (p) {
        var im = itemMap(p), rows = p.cargos.map(function (c) {
          var rem = soma(c.itens, function (n) { return im[n] && im[n].tipo === 'Recursos Humanos' ? im[n].tot : 0; }), enc = soma(c.itens, function (n) { return im[n] && im[n].tipo === 'Tributo' ? im[n].tot : 0; });
          return [c.cargo, R(rem), R(enc), pct(enc, rem), R(rem + enc)];
        });
        var rem = soma(rows, function (r) { return r[1]; }), enc = soma(rows, function (r) { return r[2]; });
        return { cols: [C('Cargo', 'texto', 2.2), C('Remuneração', 'moeda', 1.4), C('Encargos', 'moeda', 1.3), C('Encargos / remun.', 'pct', 1.2), C('Total', 'moeda', 1.4)], rows: rows, tot: ['Total', rem, enc, pct(enc, rem), rem + enc] };
      } },
    { id: 'rh-pessoas-mes', grupo: 'RH', titulo: 'Pessoas-mês por cargo', desc: 'Quantidade de pessoas × meses de contratação de cada cargo, e a participação no total.', perm: 'rh',
      build: function (p) {
        var tot = soma(p.cargos, function (c) { return c.qtd * c.meses; });
        var rows = p.cargos.map(function (c) { return [c.cargo, c.qtd, c.meses, c.qtd * c.meses, pct(c.qtd * c.meses, tot)]; });
        return { cols: [C('Cargo', 'texto', 2.2), C('Qtd.', 'int', .7), C('Meses', 'int', .7), C('Pessoas-mês', 'int', 1.1), C('% do total', 'pct', 1)], rows: rows, tot: ['Total', soma(rows, function (r) { return r[1]; }), null, tot, 1] };
      } },
    { id: 'rh-relacao', grupo: 'RH', titulo: 'Beneficiários por profissional', desc: 'Relação entre vagas e equipe: por professor, por monitor, por profissional de campo e por núcleo.', perm: 'rh',
      build: function (p) {
        var v = p.proposta.publico_direto, q = function (t) { return soma(p.cargos.filter(function (c) { return c.tipo === t; }), function (c) { return c.qtd; }); };
        var prof = q('Professor'), mon = q('Monitor'), tot = soma(p.cargos, function (c) { return c.qtd; });
        var L = [['Professores', prof], ['Monitores', mon], ['Professores + monitores', prof + mon], ['Toda a equipe', tot]];
        var rows = L.map(function (l) { return [l[0], l[1], div(v, l[1]), div(l[1], p.nucleos.length)]; });
        return { cols: [C('Grupo', 'texto', 2), C('Pessoas', 'int', 1), C('Beneficiários por pessoa', 'dec', 1.6), C('Pessoas por núcleo', 'dec', 1.4)], rows: rows, tot: null, aviso: 'Beneficiários considerados: ' + nf.format(v) + ' vagas diretas.' };
      } },
    { id: 'rh-ticket', grupo: 'RH', titulo: 'Tickets da equipe (transporte)', desc: 'Tickets (vale-transporte) previstos por função: valor por dia, quantidade e total.', perm: 'rh',
      build: function (p) {
        var im = itemMap(p), rows = [];
        p.cargos.forEach(function (c) { c.tickets.forEach(function (n) { var i = im[n]; if (i) rows.push([c.cargo, i.item, R(i.un), i.total_un, R(i.tot)]); }); });
        return { cols: [C('Cargo', 'texto', 2), C('Item', 'texto', 2.4), C('Valor por dia', 'moeda', 1.2), C('Qtd. total', 'int', 1), C('Total', 'moeda', 1.3)], rows: rows,
          tot: ['Total', '', null, soma(rows, function (r) { return r[3]; }), soma(rows, function (r) { return r[4]; })], vazio: 'Nenhum cargo com ticket.' };
      } },
    { id: 'rh-participacao', grupo: 'RH', titulo: 'Peso do pessoal no repasse', desc: 'Quanto do repasse vai para pessoal (remuneração e encargos) e quanto para o restante do projeto.', perm: 'rh',
      build: function (p) {
        var tot = soma(p.itens, function (i) { return i.tot; }), im = itemMap(p), tn = {};
        p.cargos.forEach(function (c) { c.tickets.forEach(function (n) { tn[n] = 1; }); });
        var tk = soma(Object.keys(tn), function (n) { return im[n] ? im[n].tot : 0; });
        var a = soma(p.itens.filter(function (i) { return pessoal(i) && !tn[i.n]; }), function (i) { return i.tot; });
        var rows = [['Remuneração e encargos', R(a), pct(a, tot)], ['Tickets da equipe (transporte)', R(tk), pct(tk, tot)], ['Demais despesas do projeto', R(tot - a - tk), pct(tot - a - tk, tot)]];
        return { cols: [C('Parte do repasse', 'texto', 2.4), C('Valor', 'moeda', 1.4), C('% do repasse', 'pct', 1.1)], rows: rows, tot: ['Total', R(tot), 1] };
      } }
  ];

  /* Acrescenta sem duplicar (caso o arquivo seja carregado duas vezes) */
  NOVOS.forEach(function (n) { if (!API.porId(n.id)) API.lista.push(n); });
})();
