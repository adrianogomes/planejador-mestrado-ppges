// Exportação: arquivo do plano (.json), CSV e PDF (via impressão do navegador).
(function () {
  'use strict';
  const E = window.PPGES;
  const { esc, baixar, slug, fmt, dataHoje, avisar } = window.Util;

  const nomeBase = (estado) => `plano-estudos-${slug(estado.plano.aluno.nome || 'ppges')}`;

  function salvarPlano(estado) {
    const dados = {
      formato: 'planejador-ppges-plano',
      versao: 1,
      salvoEm: new Date().toISOString(),
      regras: { versao: estado.regras.versao, personalizadas: estado.personalizadas },
      plano: estado.plano,
    };
    baixar(`${nomeBase(estado)}.json`, JSON.stringify(dados, null, 2), 'application/json');
    avisar('Arquivo do plano baixado.', 'ok');
  }

  // Classe, base, bônus, fatores, horas e critérios marcados numa produção, em texto.
  function detalheProducao(cat, p) {
    const nomes = (lista, ids) => (lista || []).filter((x) => (ids || []).includes(x.id)).map((x) => x.nome);
    const partes = [
      ...nomes([...(cat.classes || []), ...(cat.base || [])], p.classes),
      ...nomes(cat.fatores, p.fatores),
      ...nomes([...(cat.baseOuBonus || []), ...(cat.bonus || [])], p.bonus).map((n) => `bônus: ${n}`),
      ...nomes(cat.criterios, p.criterios),
    ];
    if (cat.calculo === 'horas' && p.horas) partes.push(`${p.horas} h`);
    if (cat.calculo === 'edicao' && p.edicao) partes.unshift(`edição ${p.edicao}`);
    if (cat.calculo === 'conselho' && p.creditosConselho) partes.push(`estimativa ${p.creditosConselho} ${Number(p.creditosConselho) === 1 ? 'crédito' : 'créditos'}`);
    if (cat.distribuiCoautores && p.percentual !== undefined && p.percentual !== '' && Number(p.percentual) !== 100) partes.push(`${p.percentual}% dos créditos`);
    return partes.join(' · ');
  }

  // Lista única de itens, usada no CSV e no PDF.
  function itensDoPlano(estado) {
    const { regras, plano } = estado;
    const res = estado.resultado || E.avaliar(regras, plano, estado.modo);
    const sit = (cat, id) => E.situacao(regras, cat, id).nome;
    const pos = (s) => E.posicaoNoCurso(plano.aluno.ingresso, s);
    const linhas = [];
    const add = (o) => linhas.push({ ...o, posicao: pos(o.semestre), contabilizado: res.itens[o.id]?.contabilizado ?? 0, conta: !!res.itens[o.id]?.conta, avisos: (res.itens[o.id]?.avisos || []).join(' | ') });
    for (const d of plano.disciplinas) add({ id: d.id, categoria: 'Disciplina', codigo: d.codigo || '', nome: d.nome || '(sem nome)', grupo: d.grupo ? `Grupo ${d.grupo}` : '', tipo: d.catalogoId ? 'Catálogo IN II' : 'Outra', semestre: d.semestre || '', creditos: Number(d.creditos) || 0, situacao: sit('disciplina', d.situacao), qualis: '', descricao: '' });
    for (const a of plano.estagio) add({ id: a.id, categoria: regras.estagio.nome, codigo: regras.estagio.codigo || '', nome: a.descricao || regras.estagio.nome, grupo: '', tipo: '', semestre: a.semestre || '', creditos: Number(a.creditos) || 0, situacao: sit('atividade', a.situacao), qualis: '', descricao: '' });
    for (const a of plano.seminarios) add({ id: a.id, categoria: regras.seminario.nome, codigo: regras.seminario.codigo || '', nome: a.descricao || regras.seminario.nome, grupo: '', tipo: a.horas ? `${a.horas} h certificadas` : '', semestre: a.semestre || '', creditos: Number(a.creditos) || 0, situacao: sit('atividade', a.situacao), qualis: '', descricao: '' });
    for (const p of plano.producoes) {
      const ref = E.categoriaProducao(regras, p.categoria);
      add({ id: p.id, categoria: 'Produção', codigo: '', nome: p.titulo || '(sem título)', grupo: ref?.cap.nome || '', tipo: ref?.cat.nome || p.tipoAntigo || p.categoria || '', detalhe: ref ? detalheProducao(ref.cat, p) : '', semestre: p.semestre || '', creditos: res.itens[p.id]?.informado ?? E.valorProducao(regras, p), situacao: sit('producao', p.situacao), qualis: p.qualis || '', descricao: p.descricao || '' });
    }
    linhas.sort((a, b) => E.compararSemestres(a.semestre, b.semestre));
    return { linhas, res };
  }

  function csv(estado) {
    const { linhas, res } = itensDoPlano(estado);
    const cab = ['Categoria', 'Código', 'Nome / título', 'Grupo / capítulo', 'Tipo / categoria', 'Classe, bônus e critérios', 'Semestre', 'Semestre do curso', 'Créditos informados', 'Créditos contabilizados', 'Situação', 'Qualis', 'Descrição', 'Avisos'];
    const cel = (v) => {
      const s = String(v ?? '');
      return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const num = (n) => String(n).replace('.', ',');
    const rows = [cab, ...linhas.map((l) => [l.categoria, l.codigo, l.nome, l.grupo, l.tipo, l.detalhe || '', l.semestre, l.posicao ?? '', num(l.creditos), num(l.contabilizado), l.situacao, l.qualis, l.descricao, l.avisos])];
    rows.push([]);
    rows.push(['Resumo', '', estado.modo === 'atual' ? 'Situação atual' : 'Plano completo']);
    for (const c of res.checks) {
      const v = typeof c.atual === 'number' ? `${num(c.atual)}${typeof c.alvo === 'number' ? ` / ${c.limite ? 'máx. ' : ''}${c.alvo}` : ''}` : '';
      rows.push(['Requisito', '', c.nome, '', '', '', '', '', v, '', c.limite ? 'limite' : c.ok ? 'atendido' : 'pendente', '', c.fonte || '', '']);
    }
    const texto = '﻿' + rows.map((r) => r.map(cel).join(';')).join('\r\n');
    baixar(`${nomeBase(estado)}.csv`, texto, 'text/csv;charset=utf-8');
    avisar('CSV baixado.', 'ok');
  }

  function tabelaItens(itens, mostrarSemestre) {
    return `<table class="p-itens"><colgroup><col style="width:54%"><col style="width:22%"><col style="width:8%"><col style="width:16%"></colgroup><thead><tr><th>Componente</th><th>${mostrarSemestre ? 'Semestre' : 'Grupo / tipo'}</th><th class="n">Créd.</th><th>Situação</th></tr></thead><tbody>
      ${itens.map((i) => `<tr class="${i.conta ? '' : 'p-inativo'}">
        <td><span class="p-cat">${esc(i.categoria)}${mostrarSemestre && i.tipo && i.categoria === 'Produção' ? ` · ${esc(i.tipo)}` : ''}</span>${i.codigo ? `<span class="p-cod">${esc(i.codigo)}</span> ` : ''}${esc(i.nome)}${i.qualis ? ` <span class="p-cod">Qualis ${esc(i.qualis)}</span>` : ''}${i.detalhe ? `<div class="p-desc">${esc(i.detalhe)}</div>` : ''}${i.descricao ? `<div class="p-desc">${esc(i.descricao)}</div>` : ''}${i.avisos ? `<div class="p-aviso">${esc(i.avisos)}</div>` : ''}</td>
        <td>${esc(mostrarSemestre ? (i.semestre ? `${i.semestre}${i.posicao >= 1 ? ` · ${i.posicao}º` : ''}` : '—') : [i.grupo, i.tipo].filter(Boolean).join(' · '))}</td>
        <td class="n">${i.contabilizado !== i.creditos ? `${fmt(i.contabilizado)}<small>/${fmt(i.creditos)}</small>` : fmt(i.creditos)}</td>
        <td>${esc(i.situacao)}</td></tr>`).join('')}
      </tbody></table>`;
  }

  function blocosPorSemestre(linhas, ingresso) {
    const porSem = {};
    for (const l of linhas) (porSem[l.semestre || 'Sem semestre'] ||= []).push(l);
    return Object.entries(porSem).map(([s, itens]) => {
      const pos = E.posicaoNoCurso(ingresso, s);
      const soma = itens.reduce((t, i) => t + i.contabilizado, 0);
      const rotulo = pos == null ? s : pos < 1 ? `${s} · antes do ingresso` : `${s} · ${pos}º semestre`;
      return `<section class="p-sem"><h3>${esc(rotulo)} <span>${fmt(soma)} créditos</span></h3>${tabelaItens(itens, false)}</section>`;
    }).join('') || '<p>Nenhum componente no plano.</p>';
  }

  function blocosPorCategoria(estado, linhas, res) {
    const { regras } = estado;
    const blocos = [];
    const chk = (id) => res.checks.find((c) => c.id === id);
    const minTxt = (c, rot) => c ? `<span class="p-min ${c.ok ? 'ok' : 'falta'}">${fmt(c.atual)} ${c.atual === 1 ? 'crédito' : 'créditos'} · ${rot} ${fmt(c.alvo)} ${c.ok ? '✓' : '(pendente)'}</span>` : '';
    for (const g of regras.grupos) {
      const itens = linhas.filter((l) => l.categoria === 'Disciplina' && l.grupo === `Grupo ${g.id}`);
      const c = chk(`grupo-${g.id}`);
      const soma = itens.reduce((t, i) => t + i.contabilizado, 0);
      blocos.push({ titulo: `Grupo ${g.id} · ${g.nome}`, info: c ? minTxt(c, 'mínimo') : `<span>${fmt(soma)} créditos</span>`, itens });
    }
    const outrosDisc = linhas.filter((l) => l.categoria === 'Disciplina' && !regras.grupos.some((g) => l.grupo === `Grupo ${g.id}`));
    if (outrosDisc.length) blocos.push({ titulo: 'Outras disciplinas', info: '', itens: outrosDisc });
    const est = linhas.filter((l) => l.categoria === regras.estagio.nome);
    blocos.push({ titulo: regras.estagio.nome, info: minTxt(chk('estagio'), 'mínimo'), itens: est });
    const sem = linhas.filter((l) => l.categoria === regras.seminario.nome);
    blocos.push({ titulo: 'Seminários de Andamento', info: minTxt(chk('seminario'), 'mínimo'), itens: sem });
    for (const cap of regras.producao.capitulos || []) {
      const itens = linhas.filter((l) => l.categoria === 'Produção' && l.grupo === cap.nome);
      if (!itens.length) continue;
      const soma = itens.reduce((t, i) => t + i.contabilizado, 0);
      blocos.push({ titulo: `Produções · ${cap.nome}`, info: `<span>${fmt(soma)} créditos${cap.teto != null ? ` · máx. ${cap.teto}` : ''}</span>`, itens });
    }
    const orf = linhas.filter((l) => l.categoria === 'Produção' && !(regras.producao.capitulos || []).some((c) => c.nome === l.grupo));
    if (orf.length) blocos.push({ titulo: 'Outras produções', info: '', itens: orf });
    return blocos.map((b) => `<section class="p-sem"><h3>${esc(b.titulo)} ${b.info}</h3>${b.itens.length ? tabelaItens(b.itens, true) : '<p class="p-desc">Nada planejado.</p>'}</section>`).join('');
  }

  function painelPdf(estado, res, linhas) {
    const { regras } = estado;
    const chk = (id) => res.checks.find((c) => c.id === id);
    const total = chk('total');
    const disc = chk('disciplinas');
    const est = chk('estagio');
    const sem = chk('seminario');
    const prods = linhas.filter((l) => l.categoria === 'Produção' && l.conta);
    const artigos = prods.filter((l) => estado.plano.producoes.some((p) => p.id === l.id && p.categoria === 'artigo')).length;
    const obrig = res.checks.filter((c) => !c.limite);
    const atingidos = obrig.filter((c) => c.ok).length;
    const pct = (a, b) => Math.max(0, Math.min(100, b ? (a / b) * 100 : 0));
    const card = (rot, val, alvo, det, ok, barra = true) => `<div class="p-card ${ok == null ? '' : ok ? 'ok' : 'falta'}">
      <div class="rot">${rot}</div><div class="val">${val}${alvo != null ? `<small> / ${alvo}</small>` : ''}</div>
      ${det ? `<div class="det">${det}</div>` : ''}${barra && alvo ? `<div class="mini"><span style="width:${pct(parseFloat(String(val).replace(',', '.')), alvo)}%"></span></div>` : ''}</div>`;
    const grupos = Object.entries(regras.disciplinas.minimosPorGrupo || {}).map(([g, m]) => { const c = chk(`grupo-${g}`); return `G${g}: ${fmt(c?.atual || 0)}/${m} ${c?.ok ? '✓' : '✗'}`; }).join(' · ');
    const pub = chk('publicacao');
    return `<div class="p-dash">
      ${card('Créditos totais', fmt(total.atual), regras.creditosTotais, `Disciplinas ${fmt(total.composicao.disciplinas)} · Estágio ${fmt(total.composicao.estagio)} · Seminário ${fmt(total.composicao.seminario)} · Produções ${fmt(total.composicao.producao)}`, total.ok)}
      ${card('Disciplinas', fmt(disc.atual), disc.alvo, grupos, disc.ok && res.checks.filter((c) => c.id.startsWith('grupo-')).every((c) => c.ok))}
      ${card('Requisitos atingidos', String(atingidos), obrig.length, atingidos === obrig.length ? 'Todos os requisitos verificados.' : `${obrig.length - atingidos} pendente(s), detalhes na última página.`, atingidos === obrig.length)}
      ${card(regras.estagio.nome, est.dispensa ? 'Dispensa' : fmt(est.atual), est.dispensa ? null : `${est.alvo} a ${est.maximo}`, '', est.ok, false)}
      ${card('Seminário de Andamento', fmt(sem.atual), `${sem.alvo} a ${sem.maximo}`, `${linhas.filter((l) => l.categoria === regras.seminario.nome && l.conta).length} edição(ões)`, sem.ok, false)}
      ${card('Produções e artigos', fmt(res.totais.producao), chk('producao') ? `máx. ${fmt(chk('producao').alvo)}` : null, `${prods.length} produção(ões), ${artigos} artigo(s) · Publicação para a defesa: ${pub?.ok ? 'atendida' : 'pendente'}`, pub ? pub.ok : null, false)}
    </div>`;
  }

  function pdf(estado, agrupamento = 'semestre') {
    const { regras, plano } = estado;
    const { linhas, res } = itensDoPlano(estado);
    const a = plano.aluno;
    const total = res.checks.find((c) => c.id === 'total');

    const corpo = agrupamento === 'categoria' ? blocosPorCategoria(estado, linhas, res) : blocosPorSemestre(linhas, a.ingresso);

    const checks = res.checks.map((c) => {
      const v = typeof c.atual === 'number' ? `${fmt(c.atual)}${typeof c.alvo === 'number' ? ` / ${c.limite ? 'máx. ' : ''}${fmt(c.alvo)}` : ''}` : (c.detalhe || '');
      const st = c.limite ? (c.ok ? 'Dentro do limite' : 'Acima do limite') : c.ok ? 'Atendido' : 'Pendente';
      return `<tr><td>${esc(c.nome)}</td><td>${esc(v)}</td><td class="p-st ${c.limite ? 'lim' : c.ok ? 'ok' : 'falta'}">${st}</td><td class="p-fonte">${esc(c.fonte || '')}</td></tr>`;
    }).join('');

    const comp = total.composicao;
    const soma = Math.max(regras.creditosTotais, total.atual);
    const barra = [['disciplinas', 'Disciplinas'], ['estagio', 'Estágio'], ['seminario', 'Seminário'], ['producao', 'Produções']]
      .map(([k, n]) => comp[k] ? `<span class="pb-${k}" style="width:${(comp[k] / soma) * 100}%">${(comp[k] / soma) > 0.12 ? `${n} ${fmt(comp[k])}` : ''}</span>` : '').join('');

    const campo = (rot, v) => `<div><dt>${rot}</dt><dd>${esc(v) || '—'}</dd></div>`;
    document.getElementById('impressao').innerHTML = `
      <div class="p-doc">
        <header class="p-cab">
          <div>
            <p class="p-inst">Documento não oficial · simulação de planejamento</p>
            <h1>Plano de Estudos</h1>
            <p class="p-prog">${esc(regras.programa?.nome || '')} · ${esc(regras.programa?.sigla || '')}</p>
          </div>
          <div class="p-selo ${res.concluido ? 'ok' : ''}">
            <strong>${fmt(total.atual)}<small>/${regras.creditosTotais}</small></strong>
            <span>créditos · ${estado.modo === 'atual' ? 'situação atual' : 'plano completo'}</span>
          </div>
        </header>
        <dl class="p-aluno">
          ${campo('Aluno(a)', a.nome)}${campo('Matrícula', a.matricula)}${campo('E-mail', a.email)}
          ${campo('Orientador(a)', a.orientador)}${campo('Coorientador(a)', a.coorientador)}${campo('Ingresso', a.ingresso)}
        </dl>
        <h2>Resumo</h2>
        ${painelPdf(estado, res, linhas)}
        <div class="p-barra">${barra}</div>
        ${res.avisos.length ? `<div class="p-avisos"><strong>Avisos</strong><ul>${[...new Set(res.avisos.map((x) => x.texto))].map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
        <h2>${agrupamento === 'categoria' ? 'Plano por categoria' : 'Plano por semestre'}</h2>
        ${corpo}
        ${a.observacoes ? `<h2>Observações</h2><p>${esc(a.observacoes)}</p>` : ''}
        <section class="p-quebra">
          <h2>Situação dos requisitos</h2>
          <table class="p-req"><thead><tr><th>Requisito</th><th>Valor</th><th>Situação</th><th>Fonte</th></tr></thead><tbody>${checks}</tbody></table>
          ${'' /* Assinaturas ocultas a pedido. Para voltar a exibir, troque esta linha por:
          <div class="p-assin">
            <div><span></span>Aluno(a)</div>
            <div><span></span>Orientador(a)</div>
          </div>
          */}
          <footer class="p-rod">Gerado em ${dataHoje()} pelo Planejador do Mestrado PPGES. Regras: ${esc(regras.versao || '')}${estado.personalizadas ? ' (personalizadas, diferentes das oficiais)' : ''}. </footer>
          <div class="p-aviso-legal"><strong>Aviso importante.</strong> ${esc(window.Util.AVISO_LEGAL)}</div>
        </section>
      </div>`;
    const tituloAntigo = document.title;
    document.title = `${nomeBase(estado)}-${agrupamento}`;
    const restaurar = () => { document.title = tituloAntigo; window.removeEventListener('afterprint', restaurar); };
    window.addEventListener('afterprint', restaurar);
    setTimeout(() => window.print(), 50);
  }

  let estadoPdf = null;
  function perguntarPdf(estado) {
    estadoPdf = estado;
    document.getElementById('dlg-pdf').showModal();
  }
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-pdf]');
    if (!b) return;
    const dlg = document.getElementById('dlg-pdf');
    if (b.dataset.pdf === 'gerar') {
      const ag = dlg.querySelector('input[name="agrupamento"]:checked')?.value || 'semestre';
      dlg.close();
      pdf(estadoPdf, ag);
    } else dlg.close();
  });

  window.Exportar = { salvarPlano, csv, pdf, perguntarPdf, itensDoPlano };
})();
