// Motor de verificação da integralização (sem dependência do navegador).
(function (raiz) {
'use strict';

const MODOS = { plano: 'plano', atual: 'atual' };

// ---------- Semestres ----------
function parseSemestre(s) {
  const m = /^(\d{4})\/([12])$/.exec(String(s || '').trim());
  return m ? { ano: +m[1], periodo: +m[2], indice: +m[1] * 2 + (+m[2] - 1) } : null;
}
function semestreDeIndice(i) {
  return `${Math.floor(i / 2)}/${(i % 2) + 1}`;
}
function compararSemestres(a, b) {
  const pa = parseSemestre(a), pb = parseSemestre(b);
  if (!pa && !pb) return 0;
  if (!pa) return 1;
  if (!pb) return -1;
  return pa.indice - pb.indice;
}
// Posição do semestre no curso: 1 = semestre de ingresso.
function posicaoNoCurso(ingresso, semestre) {
  const pi = parseSemestre(ingresso), ps = parseSemestre(semestre);
  if (!pi || !ps) return null;
  return ps.indice - pi.indice + 1;
}

const num = (v) => {
  const n = Number(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

function situacao(regras, categoria, id) {
  const lista = regras.situacoes?.[categoria] || [];
  return lista.find((s) => s.id === id) || lista[0] || { id, conta: true, concluida: false };
}

function contaNoModo(sit, modo) {
  return modo === MODOS.atual ? !!sit.concluida : !!sit.conta;
}

// ---------- Produções (IN III, Anexo I) ----------
const r2 = (v) => Math.round(v * 1e6) / 1e6; // corta ruído de ponto flutuante; não arredonda créditos

function indexarCategorias(regras) {
  const cats = {};
  for (const cap of regras.producao?.capitulos || []) for (const c of cap.categorias || []) cats[c.id] = { cat: c, cap };
  return cats;
}
// { cap, cat } da categoria de uma produção, ou null.
function categoriaProducao(regras, categoriaId) {
  return indexarCategorias(regras)[categoriaId] || null;
}

// Vínculo, autoria e prazo (IN III, Art. 2º; Anexo I, Art. 1º).
function elegibilidadeProducao(P, cat, item, opts) {
  const avisos = [];
  const a = item.autoria || {};
  if (item.vinculado === false) return { ok: false, avisos: ['Sem vínculo com a dissertação, projeto de P&D&I ou linha do PPGES (Anexo I, Art. 1º)'] };
  const pos = posicaoNoCurso(opts.ingresso, item.semestre);
  let anterior = false;
  if (pos != null && pos < 1) {
    const jan = P.janelaAnteriorIngresso?.semestres ?? 0;
    if (!cat.permiteAnteriorIngresso || pos < 1 - jan) return { ok: false, avisos: ['Feita antes do ingresso: não vale (IN III, Art. 2º)'] };
    if (a.docentePPGES === false || a.alinhadoProjeto === false) return { ok: false, avisos: ['Publicação do ano anterior ao ingresso precisa de docente do PPGES e alinhamento ao projeto (IN III, Art. 2º, § 2º)'] };
    anterior = true;
    avisos.push('Publicação do ano anterior ao ingresso: o orientador precisa aprovar e justificar (IN III, Art. 2º, § 2º)');
  }
  if (cat.autoria === 'orientador' && !anterior && a.comOrientador === false) return { ok: false, avisos: ['Precisa ser em coautoria com o orientador (IN III, Art. 2º, § 1º)'] };
  if (cat.autoria === 'orientador-computacao' && (a.comOrientador === false || a.computacao === false)) return { ok: false, avisos: ['Produção tecnológica precisa ser com o orientador e relacionada à Computação (IN III, Art. 2º, § 1º)'] };
  return { ok: true, avisos };
}

// Bônus marcados; os comprovados pelo mesmo ato contam uma vez, pelo maior (Anexo I, Art. 6º, § 1º; Art. 13, § 3º).
function somarBonus(lista, marcados, mesmoAto) {
  const val = Object.fromEntries((lista || []).map((b) => [b.id, b.creditos]));
  const sel = [...new Set(marcados || [])].filter((id) => id in val);
  const juntos = sel.filter((id) => (mesmoAto || []).includes(id));
  let soma = sel.filter((id) => !juntos.includes(id)).reduce((s, id) => s + val[id], 0);
  if (juntos.length) soma += Math.max(...juntos.map((id) => val[id]));
  return soma;
}

// Valor de uma produção antes dos tetos acima do item (seção, categoria, capítulo, global).
function valorProducao(cat, item) {
  const avisos = [];
  const classes = item.classes || [];
  let v = 0;
  switch (cat.calculo) {
    case 'classe': {
      const c = (cat.classes || []).find((x) => x.id === classes[0]);
      if (!c) return { v: 0, avisos: ['Classe não informada'] };
      v = c.porQualis ? (c.porQualis[item.qualis] ?? c.outros) : c.creditos;
      for (const f of cat.fatores || []) if ((item.fatores || []).includes(f.id)) v *= f.fator;
      break;
    }
    case 'baseBonus': {
      const marcados = new Set([...classes, ...(item.bonus || [])]);
      const base = (cat.base || []).filter((b) => marcados.has(b.id)).map((b) => b.creditos);
      const bob = (cat.baseOuBonus || []).filter((b) => marcados.has(b.id));
      let vb = base.length ? Math.max(...base) : 0;
      let bonusIds = [...(item.bonus || []), ...bob.map((b) => b.id)];
      if (!vb && bob.length) { // licenciamento como único marco externo vira base (Art. 16, § 2º)
        vb = Math.max(...bob.map((b) => b.creditos));
        bonusIds = bonusIds.filter((id) => !bob.some((b) => b.id === id));
      }
      if (cat.tetoBase != null) vb = Math.min(vb, cat.tetoBase);
      if (!vb) {
        if ((item.bonus || []).length) avisos.push('Bônus sem a pontuação de base não contam (Anexo I, Art. 2º, § 2º)');
        else avisos.push('Marque a base que comprova a produção');
        return { v: 0, avisos };
      }
      let bonus = somarBonus([...(cat.bonus || []), ...(cat.baseOuBonus || [])], bonusIds, item.mesmoAto);
      if (cat.tetoBonus != null && bonus > cat.tetoBonus) { avisos.push(`Bônus limitados a ${cat.tetoBonus}`); bonus = cat.tetoBonus; }
      v = vb + bonus;
      break;
    }
    case 'cumulativo': {
      for (const c of cat.classes || []) {
        if (!classes.includes(c.id)) continue;
        if (c.requer && !item[c.requer]) { avisos.push(`${c.nome}: exige ${c.requer === 'tracao' ? 'tração comprovada' : c.requer}`); continue; }
        v += c.creditos;
      }
      if (v > 0) v += somarBonus(cat.bonus, item.bonus, item.mesmoAto);
      else if ((item.bonus || []).length) avisos.push('Bônus sem a pontuação de base não contam (Anexo I, Art. 2º, § 2º)');
      break;
    }
    case 'conselho':
      v = num(item.creditosConselho);
      avisos.push('Pontuação definida pelo Conselho no pedido; o valor é uma estimativa (Anexo I, Art. 10)');
      break;
    case 'externo':
      return { v: 0, avisos: ['Lançar no componente de estágio, não como produção'] };
    default:
      return { v: 0, avisos: [] }; // horas e edicao são apuradas no curso
  }
  if (cat.tetoPorItem != null && v > cat.tetoPorItem) { avisos.push(`Limitado a ${cat.tetoPorItem} por item`); v = cat.tetoPorItem; }
  if (cat.distribuiCoautores && item.percentual != null && item.percentual !== '') v *= Math.min(100, num(item.percentual)) / 100;
  return { v: r2(v), avisos };
}

// Créditos que uma produção vale sozinha (para mostrar no cartão e no formulário).
// Extensão (horas) e WPIES (edição) são apurados no curso; aqui vai o valor do item isolado.
function creditosDaProducao(regras, item) {
  const ref = categoriaProducao(regras, item.categoria);
  if (!ref) return 0;
  const { cat } = ref;
  if (cat.calculo === 'horas' || cat.calculo === 'edicao') {
    const r = calcularProducoes(regras.producao, [{ ...item, id: '_' , semestre: '' }], { ingresso: '' });
    return r.porItem._?.bruto || 0;
  }
  return valorProducao(cat, item).v;
}

// Cálculo das produções que contam no modo escolhido. opts: { ingresso, estagio }.
function calcularProducoes(P, producoes, opts = {}) {
  const cats = {};
  for (const cap of P.capitulos || []) for (const c of cap.categorias || []) cats[c.id] = { cat: c, cap };
  const porItem = {};
  const reg = (id) => (porItem[id] ||= { bruto: 0, contabilizado: 0, avisos: [] });
  const ordem = (producoes || []).map((p, i) => ({ p, i }))
    .sort((a, b) => ((parseSemestre(a.p.semestre)?.indice ?? 1e9) - (parseSemestre(b.p.semestre)?.indice ?? 1e9)) || a.i - b.i)
    .map((x) => x.p);

  const validos = [];
  for (const p of ordem) {
    const r = reg(p.id);
    const ref = cats[p.categoria];
    if (!ref) { r.avisos.push(p.migrado ? 'Escolha a categoria desta produção pela IN III' : 'Categoria não existe nas regras'); continue; }
    const e = elegibilidadeProducao(P, ref.cat, p, opts);
    r.avisos.push(...e.avisos);
    if (!e.ok) continue;
    const { v, avisos } = valorProducao(ref.cat, p);
    r.bruto = v;
    r.avisos.push(...avisos);
    validos.push(p);
  }

  // Mesmo item (revisões, novo depósito, livro e capítulo do mesmo livro, benchmark e dados): fica a maior pontuação.
  const byId = Object.fromEntries(validos.map((q) => [q.id, q]));
  const raiz = (p) => { let x = p, n = 0; while (x.mesmoItemDe && byId[x.mesmoItemDe] && n++ < 50) x = byId[x.mesmoItemDe]; return x.id; };
  const gruposMesmo = {};
  for (const p of validos) (gruposMesmo[raiz(p)] ||= []).push(p);
  const fora = new Set();
  for (const g of Object.values(gruposMesmo)) {
    if (g.length < 2) continue;
    const melhor = g.reduce((m, p) => (porItem[p.id].bruto > porItem[m.id].bruto ? p : m), g[0]);
    for (const p of g) if (p !== melhor) { fora.add(p.id); porItem[p.id].avisos.push('Integra o mesmo item de outra produção; conta só a maior pontuação (Anexo I, Art. 5º, § 1º)'); }
  }
  const ativos = validos.filter((p) => !fora.has(p.id));

  // Acúmulo dentro da categoria.
  const valorCategoria = {};
  const porCat = {};
  for (const p of ativos) (porCat[p.categoria] ||= []).push(p);
  for (const [cid, lista] of Object.entries(porCat)) {
    const { cat } = cats[cid];
    if (cat.calculo === 'horas' || cat.calculo === 'edicao') {
      const acumulado = (prefixo) => {
        if (cat.calculo === 'horas') {
          const horas = prefixo.reduce((s, q) => s + num(q.horas), 0);
          const ch = Math.min(cat.tetoHoras ?? Infinity, Math.floor(horas / cat.horasPorCredito));
          if (ch < 1) return 0; // bônus exigem ao menos 1 crédito por horas (Art. 18, parágrafo único)
          const bonus = new Set(prefixo.flatMap((q) => q.bonus || [])); // cada bônus uma vez no curso
          return ch + (cat.bonus || []).filter((b) => bonus.has(b.id)).reduce((s, b) => s + b.creditos, 0);
        }
        const porEdicao = {};
        for (const q of prefixo) for (const c of q.criterios || []) (porEdicao[String(q.edicao ?? q.semestre ?? '')] ||= new Set()).add(c);
        let soma = 0;
        for (const sel of Object.values(porEdicao)) { // cada critério uma vez por edição (Art. 19, § 2º)
          if (!sel.has('participacao')) continue; // demais critérios exigem a participação (Anexo I, Art. 2º, § 2º)
          for (const c of cat.criterios) {
            if (!sel.has(c.id)) continue;
            if (cat.criterios.some((x) => x.substitui === c.id && sel.has(x.id))) continue; // trabalho com artigo já inclui a apresentação
            soma += c.creditos;
          }
        }
        return soma;
      };
      let antes = 0;
      lista.forEach((p, k) => {
        const depois = acumulado(lista.slice(0, k + 1));
        const v = r2(depois - antes); antes = depois;
        porItem[p.id].bruto = v;
        valorCategoria[p.id] = v;
        if (!v && ((p.bonus || []).length || (p.criterios || []).length)) porItem[p.id].avisos.push(cat.calculo === 'horas' ? 'Bônus de extensão exigem ao menos 1 crédito por horas (Art. 18, parágrafo único)' : 'Sem participação comprovada na edição ou critério já pontuado nela');
      });
    } else if (cat.acumulo === 'maior') {
      const melhor = lista.reduce((m, p) => (porItem[p.id].bruto > porItem[m.id].bruto ? p : m), lista[0]);
      for (const p of lista) {
        if (p === melhor) valorCategoria[p.id] = porItem[p.id].bruto;
        else { valorCategoria[p.id] = 0; if (porItem[p.id].bruto) porItem[p.id].avisos.push(`Conta só a maior pontuação em ${cat.nome} (Anexo I, Art. 5º, § 2º)`); }
      }
    } else {
      for (const p of lista) valorCategoria[p.id] = porItem[p.id].bruto;
    }
  }

  // Tetos em cascata, na ordem dos semestres: seção > categoria > teto compartilhado > capítulo > global.
  const tetoGlobal = Math.max(0, (P.tetoGlobal ?? Infinity) - (P.estagioContaNoTeto ? num(opts.estagio) : 0));
  const usado = { secao: {}, cat: {}, compart: {}, cap: {} };
  const informado = { secao: {}, cat: {}, compart: {}, cap: {} };
  const somar = (m, k, v) => { m[k] = r2((m[k] || 0) + v); };
  let total = 0, totalInformado = 0;
  const aplicar = (v, usadoAte, teto, rotulo, r) => {
    if (teto == null) return v;
    const resta = Math.max(0, teto - usadoAte);
    if (v > resta) { r.avisos.push(`Contam ${r2(resta)}: teto de ${teto} em ${rotulo}`); return resta; }
    return v;
  };
  for (const p of ativos) {
    const { cat, cap } = cats[p.categoria];
    const r = porItem[p.id];
    const bruto = valorCategoria[p.id] || 0;
    let v = bruto;
    const classe = (cat.classes || []).find((c) => c.id === (p.classes || [])[0]);
    const sec = classe?.secao && (cat.secoes || []).find((s) => s.id === classe.secao);
    const kSec = sec && `${cat.id}:${sec.id}`;
    const comp = (cap.tetosCompartilhados || []).find((t) => t.categorias.includes(cat.id));
    if (sec) v = aplicar(v, usado.secao[kSec] || 0, sec.teto, `${cat.nome} ${sec.nome}`, r);
    v = aplicar(v, usado.cat[cat.id] || 0, cat.teto, cat.nome, r);
    if (comp) v = aplicar(v, usado.compart[comp.id] || 0, comp.teto, comp.nome || comp.categorias.map((id) => cats[id]?.cat.nome || id).join(' + '), r);
    v = aplicar(v, usado.cap[cap.id] || 0, cap.teto, cap.nome, r);
    v = aplicar(v, total, tetoGlobal, 'aproveitamento total por produções', r);
    v = r2(v);
    if (sec) { somar(usado.secao, kSec, v); somar(informado.secao, kSec, bruto); }
    somar(usado.cat, cat.id, v); somar(informado.cat, cat.id, bruto);
    if (comp) { somar(usado.compart, comp.id, v); somar(informado.compart, comp.id, bruto); }
    somar(usado.cap, cap.id, v); somar(informado.cap, cap.id, bruto);
    total = r2(total + v);
    totalInformado = r2(totalInformado + bruto);
    r.contabilizado = v;
  }
  return { total, informado: totalInformado, tetoDisponivel: tetoGlobal, porItem, usado, informadoPor: informado, porCategoria: usado.cat, porCapitulo: usado.cap };
}

// Árvore de tetos com o uso de cada nível, para as telas e os checks.
function arvoreProducao(P, calc) {
  return (P.capitulos || []).map((cap) => ({
    id: cap.id, nome: cap.nome, teto: cap.teto ?? null, fonte: cap.fonteTeto || cap.fonte,
    usado: calc.usado.cap[cap.id] || 0, informado: calc.informadoPor.cap[cap.id] || 0,
    compartilhados: (cap.tetosCompartilhados || []).map((t) => ({
      id: t.id, teto: t.teto, fonte: t.fonte, categorias: t.categorias,
      nome: t.nome || t.categorias.map((id) => (cap.categorias || []).find((c) => c.id === id)?.nome || id).join(' + '),
      usado: calc.usado.compart[t.id] || 0, informado: calc.informadoPor.compart[t.id] || 0,
    })),
    categorias: (cap.categorias || []).map((cat) => ({
      id: cat.id, nome: cat.nome, teto: cat.teto ?? null, fonte: cat.fonte, calculo: cat.calculo,
      usado: calc.usado.cat[cat.id] || 0, informado: calc.informadoPor.cat[cat.id] || 0,
      secoes: (cat.secoes || []).map((s) => ({
        id: s.id, nome: s.nome, teto: s.teto, fonte: s.fonte,
        usado: calc.usado.secao[`${cat.id}:${s.id}`] || 0, informado: calc.informadoPor.secao[`${cat.id}:${s.id}`] || 0,
      })),
    })),
  }));
}

// ---------- Migração de planos salvos com o formato antigo de produções ----------
function migrarProducao(regras, p) {
  if (!p || typeof p !== 'object' || p.categoria || !p.tipo) return p;
  const sup = regras.qualis?.superiores || [];
  const mapa = {
    'artigo-periodico': { categoria: 'artigo', classes: ['internacional'] },
    'artigo-evento': { categoria: 'artigo', classes: [sup.includes(p.qualis) ? 'internacional' : 'nacional-principal'] },
    software: { categoria: 'software', classes: [] },
    patente: { categoria: 'patente', classes: ['patente'] },
    'relatorio-tecnico': { categoria: 'documento-tecnico', classes: ['relatorio'] },
    'material-didatico': { categoria: 'documento-tecnico', classes: ['manual'] },
    'produto-processo': { categoria: 'produto-tecnologico', classes: [] },
    'representacao-discente': { categoria: 'representacao', classes: ['representacao-discente'] },
    'organizacao-evento': { categoria: 'organizacao-evento', classes: ['organizacao'] },
  };
  const { tipo, creditos, ...resto } = p;
  const novo = { ...resto, ...(mapa[tipo] || {}), migrado: true, tipoAntigo: tipo };
  if (creditos !== undefined && creditos !== '') novo.creditosAntigos = creditos;
  if (novo.categoria !== 'artigo') delete novo.qualis;
  return novo;
}

// ---------- Avaliação ----------
function avaliar(regras, plano, modo = MODOS.plano) {
  const checks = [];
  const avisos = [];
  const itens = {}; // id -> { conta, contabilizado, avisos: [] }
  const reg = (id) => (itens[id] ||= { conta: false, contabilizado: 0, avisos: [] });
  const ingresso = plano.aluno?.ingresso;
  const maxSem = regras.duracaoMaxSemestres || 4;

  const verificarSemestre = (item, rotulo, permiteAnterior) => {
    if (!item.semestre) {
      reg(item.id).avisos.push('Sem semestre definido');
      return;
    }
    const pos = posicaoNoCurso(ingresso, item.semestre);
    if (pos == null) return;
    if (pos > maxSem) {
      reg(item.id).avisos.push(`Após o ${maxSem}º semestre do curso`);
      avisos.push({ tipo: 'prazo', texto: `${rotulo} está em ${item.semestre}, depois do prazo máximo de ${maxSem} semestres (${regras.fonteDuracao || ''}).` });
    }
    if (pos < 1 && !permiteAnterior) {
      reg(item.id).avisos.push('Antes do ingresso');
    }
  };

  // --- Disciplinas ---
  const D = regras.disciplinas || {};
  const porGrupo = Object.fromEntries((regras.grupos || []).map((g) => [g.id, 0]));
  let totalDisc = 0;
  let aproveitado = 0;
  const discs = [...(plano.disciplinas || [])].sort((a, b) => compararSemestres(a.semestre, b.semestre));
  for (const d of discs) {
    const sit = situacao(regras, 'disciplina', d.situacao);
    const r = reg(d.id);
    verificarSemestre(d, d.nome || 'Disciplina', !!sit.aproveitamento);
    if (!contaNoModo(sit, modo)) continue;
    let c = num(d.creditos);
    r.informado = c;
    if (sit.aproveitamento && D.aproveitamentoMax != null) {
      const resta = Math.max(0, D.aproveitamentoMax - aproveitado);
      if (c > resta) {
        r.avisos.push(`Excede o limite de ${D.aproveitamentoMax} créditos aproveitados`);
        c = resta;
      }
      aproveitado += c;
    }
    r.conta = true;
    r.contabilizado = c;
    const g = d.grupo || D.grupoOutras || 'IV';
    porGrupo[g] = (porGrupo[g] || 0) + c;
    totalDisc += c;
  }
  const aproveitadoInformado = discs
    .filter((d) => { const s = situacao(regras, 'disciplina', d.situacao); return s.aproveitamento && contaNoModo(s, modo); })
    .reduce((s, d) => s + num(d.creditos), 0);

  for (const [g, min] of Object.entries(D.minimosPorGrupo || {})) {
    const grupo = (regras.grupos || []).find((x) => x.id === g);
    checks.push({
      id: `grupo-${g}`, secao: 'creditos',
      nome: `Grupo ${g}${grupo ? ` (${grupo.nome})` : ''}`,
      atual: porGrupo[g] || 0, alvo: min, unidade: 'créditos',
      ok: (porGrupo[g] || 0) >= min, fonte: D.fonteMinimosPorGrupo,
    });
  }
  checks.push({
    id: 'disciplinas', secao: 'creditos', nome: 'Disciplinas (Grupos I a IV)',
    atual: totalDisc, alvo: D.minimoTotal || 0, unidade: 'créditos',
    ok: totalDisc >= (D.minimoTotal || 0), fonte: D.fonteMinimoTotal,
    detalhe: 'Não inclui estágio nem seminário.',
  });
  if (D.aproveitamentoMax != null && aproveitadoInformado > 0) {
    checks.push({
      id: 'aproveitamento', secao: 'limites', nome: 'Aproveitamento de disciplinas',
      atual: aproveitadoInformado, alvo: D.aproveitamentoMax, unidade: 'créditos', limite: true,
      ok: aproveitadoInformado <= D.aproveitamentoMax, fonte: D.fonteAproveitamento,
    });
  }

  // --- Estágio e Seminário ---
  const atividade = (lista, cfg, chave, permiteDispensa) => {
    let soma = 0, dispensa = false, edicoes = 0;
    for (const a of lista || []) {
      const sit = situacao(regras, 'atividade', a.situacao);
      const r = reg(a.id);
      verificarSemestre(a, cfg.nome, false);
      if (sit.dispensa && !permiteDispensa) {
        r.avisos.push('Este componente não admite dispensa');
        continue;
      }
      if (!contaNoModo(sit, modo)) continue;
      if (sit.dispensa) { dispensa = true; r.conta = true; continue; }
      edicoes++;
      const c = num(a.creditos);
      r.informado = c;
      const resta = Math.max(0, cfg.max - soma);
      r.conta = true;
      r.contabilizado = Math.min(c, resta);
      if (c > resta) r.avisos.push(`Passa do máximo de ${cfg.max} créditos`);
      soma += r.contabilizado;
    }
    const informado = (lista || []).filter((a) => { const s = situacao(regras, 'atividade', a.situacao); return !s.dispensa && contaNoModo(s, modo); })
      .reduce((s, a) => s + num(a.creditos), 0);
    checks.push({
      id: chave, secao: 'creditos', nome: cfg.nome,
      atual: soma, alvo: cfg.min, maximo: cfg.max, unidade: 'créditos',
      ok: dispensa || soma >= cfg.min, dispensa, fonte: cfg.fonte,
      detalhe: dispensa ? `Dispensa (${regras.estagio?.fonteDispensa || ''}). Não soma créditos.` : `De ${cfg.min} a ${cfg.max} créditos.`,
    });
    if (informado > cfg.max) avisos.push({ tipo: 'limite', texto: `${cfg.nome}: ${informado} créditos informados, mas só ${cfg.max} contam.` });
    return { soma, edicoes };
  };
  const est = atividade(plano.estagio, regras.estagio, 'estagio', !!regras.estagio?.permiteDispensa);
  const sem = atividade(plano.seminarios, regras.seminario, 'seminario', false);
  if (regras.seminario?.maxEdicoes && sem.edicoes > regras.seminario.maxEdicoes) {
    avisos.push({ tipo: 'limite', texto: `Seminário de Andamento: ${sem.edicoes} edições; o máximo é ${regras.seminario.maxEdicoes} (IN IX, item 6).` });
  }

  // --- Produções (IN III, Anexo I) ---
  const P = regras.producao || { capitulos: [] };
  const prods = plano.producoes || [];
  const contam = [];
  let publicacao = null;
  for (const p of prods) {
    const sit = situacao(regras, 'producao', p.situacao);
    const r = reg(p.id);
    verificarSemestre(p, p.titulo || 'Produção', true);
    if (p.migrado) r.avisos.push('Produção do formato antigo: revise a categoria, a classe e os bônus');
    const publicada = modo === MODOS.atual ? (sit.publicada || sit.concluida) : sit.conta;
    if (!publicacao && publicada && p.vinculado !== false) {
      if (p.categoria === 'artigo' && (regras.qualis?.superiores || []).includes(p.qualis)) publicacao = p;
      else if (p.categoria && p.categoria !== 'artigo' && p.relevante) publicacao = p;
    }
    if (contaNoModo(sit, modo)) contam.push(p);
  }
  const calc = calcularProducoes(P, contam, { ingresso, estagio: est.soma });
  for (const p of contam) {
    const r = reg(p.id), c = calc.porItem[p.id] || { bruto: 0, contabilizado: 0, avisos: [] };
    r.conta = true;
    r.informado = c.bruto;
    r.contabilizado = c.contabilizado;
    r.avisos.push(...c.avisos);
  }
  const totalProd = calc.total, informadoProd = calc.informado;
  const arvore = arvoreProducao(P, calc);
  if (prods.length) {
    checks.push({
      id: 'producao', secao: 'limites', nivel: 'global', nome: 'Créditos por produção',
      atual: totalProd, alvo: calc.tetoDisponivel, unidade: 'créditos', limite: true,
      ok: true, informado: informadoProd, fonte: P.fonteTetoGlobal,
      detalhe: informadoProd > totalProd ? `${informadoProd} informados, ${totalProd} contam.` : 'Limite máximo, não é obrigatório.',
    });
    const lim = (id, nivel, nome, n, fonte, pai) => {
      if (n.teto == null || !n.informado) return;
      checks.push({ id, secao: 'limites', nivel, pai, nome, atual: n.usado, alvo: n.teto, unidade: 'créditos', limite: true, ok: true, informado: n.informado, fonte });
    };
    for (const cap of arvore) {
      lim(`producao-cap-${cap.id}`, 'capitulo', cap.nome, cap, cap.fonte, 'producao');
      for (const t of cap.compartilhados) lim(`producao-comp-${t.id}`, 'compartilhado', t.nome, t, t.fonte, `producao-cap-${cap.id}`);
      for (const cat of cap.categorias) {
        lim(`producao-cat-${cat.id}`, 'categoria', cat.nome, cat, cat.fonte, `producao-cap-${cap.id}`);
        for (const s of cat.secoes) lim(`producao-sec-${cat.id}-${s.id}`, 'secao', `${cat.nome}: ${s.nome}`, s, s.fonte, `producao-cat-${cat.id}`);
      }
    }
  }

  // --- Total ---
  const total = totalDisc + est.soma + sem.soma + totalProd;
  checks.unshift({
    id: 'total', secao: 'creditos', nome: 'Total de créditos',
    atual: total, alvo: regras.creditosTotais, unidade: 'créditos',
    ok: total >= regras.creditosTotais, fonte: 'Regimento, Art. 19, I; IN II, Seção I, 1',
    composicao: { disciplinas: totalDisc, estagio: est.soma, seminario: sem.soma, producao: totalProd },
  });

  // --- Publicação e demais requisitos ---
  if (regras.requisitoPublicacao) {
    checks.push({
      id: 'publicacao', secao: 'outros', nome: regras.requisitoPublicacao.nome,
      ok: !!publicacao, fonte: regras.requisitoPublicacao.fonte,
      detalhe: publicacao ? `Atendido por: ${publicacao.titulo || 'produção sem título'}` : regras.requisitoPublicacao.descricao,
    });
  }
  for (const req of regras.requisitos || []) {
    const v = plano.requisitos?.[req.id] || {};
    const ok = modo === MODOS.atual ? !!v.concluido : !!(v.concluido || v.semestre);
    if (v.semestre && !v.concluido) verificarSemestre({ id: `req-${req.id}`, semestre: v.semestre }, req.nome, false);
    checks.push({
      id: `req-${req.id}`, secao: 'outros', nome: req.nome, ok, fonte: req.fonte,
      detalhe: v.concluido ? 'Concluído' : v.semestre ? `Previsto para ${v.semestre}` : modo === MODOS.atual ? 'Não concluído' : 'Sem semestre previsto',
    });
  }

  // --- Por semestre ---
  const porSemestre = {};
  const somar = (lista, cat) => {
    for (const x of lista || []) {
      const r = itens[x.id];
      if (!r?.conta || !x.semestre) continue;
      const s = (porSemestre[x.semestre] ||= { disciplinas: 0, estagio: 0, seminario: 0, producao: 0, total: 0 });
      s[cat] += r.contabilizado;
      s.total += r.contabilizado;
    }
  };
  somar(plano.disciplinas, 'disciplinas');
  somar(plano.estagio, 'estagio');
  somar(plano.seminarios, 'seminario');
  somar(plano.producoes, 'producao');

  const obrigatorios = checks.filter((c) => !c.limite);
  return {
    modo, checks, avisos, itens, porSemestre, producao: arvore,
    totais: { total, disciplinas: totalDisc, estagio: est.soma, seminario: sem.soma, producao: totalProd, porGrupo, aproveitado },
    concluido: obrigatorios.every((c) => c.ok),
    pendentes: obrigatorios.filter((c) => !c.ok).length,
  };
}

// ---------- Migração de planos salvos ----------
// Produções no formato antigo (tipo) viram categoria pela IN III (migrarProducao, acima).
// Disciplinas cujo id mudou no catálogo (campo "idsAntigos"): atualiza o id e o código.
function migrarDisciplina(regras, d) {
  if (!d || typeof d !== 'object' || !d.catalogoId) return d;
  if ((regras.catalogo || []).some((c) => c.id === d.catalogoId)) return d;
  const novo = (regras.catalogo || []).find((c) => (c.idsAntigos || []).includes(d.catalogoId));
  return novo ? { ...d, catalogoId: novo.id, codigo: novo.codigo } : d;
}
function migrarPlano(regras, plano) {
  if (!plano || typeof plano !== 'object') return plano;
  const out = { ...plano };
  if (Array.isArray(plano.disciplinas)) out.disciplinas = plano.disciplinas.map((d) => migrarDisciplina(regras, d));
  if (Array.isArray(plano.producoes)) out.producoes = plano.producoes.map((p) => migrarProducao(regras, p));
  return out;
}

// ---------- Validação das regras (usada pelo editor) ----------
function validarRegras(r) {
  const erros = [];
  if (!r || typeof r !== 'object') return ['O arquivo não é um objeto JSON.'];
  if (!Number.isFinite(r.creditosTotais)) erros.push('"creditosTotais" deve ser um número.');
  if (!Array.isArray(r.grupos) || !r.grupos.length) erros.push('"grupos" deve ser uma lista não vazia.');
  if (!Array.isArray(r.catalogo)) erros.push('"catalogo" deve ser uma lista.');
  const ids = new Set();
  for (const d of r.catalogo || []) {
    if (!d.id) erros.push(`Disciplina sem "id": ${d.nome || '?'}`);
    else if (ids.has(d.id)) erros.push(`Id de disciplina repetido: ${d.id}`);
    ids.add(d.id);
    if (!(r.grupos || []).some((g) => g.id === d.grupo)) erros.push(`Disciplina ${d.id} com grupo inexistente: ${d.grupo}`);
  }
  for (const k of ['estagio', 'seminario']) {
    if (!r[k] || !Number.isFinite(r[k].min) || !Number.isFinite(r[k].max)) erros.push(`"${k}" precisa de "min" e "max".`);
  }
  const P = r.producao;
  const CALCULOS = ['classe', 'baseBonus', 'cumulativo', 'horas', 'edicao', 'conselho', 'externo'];
  if (!P || !Array.isArray(P.capitulos) || !P.capitulos.length) erros.push('"producao.capitulos" deve ser uma lista não vazia.');
  else {
    if (P.tetoGlobal != null && !Number.isFinite(P.tetoGlobal)) erros.push('"producao.tetoGlobal" deve ser um número.');
    const caps = new Set(), cats = new Set();
    for (const cap of P.capitulos) {
      if (!cap.id) erros.push(`Capítulo de produção sem "id": ${cap.nome || '?'}`);
      else if (caps.has(cap.id)) erros.push(`Id de capítulo repetido: ${cap.id}`);
      caps.add(cap.id);
      const doCap = new Set((cap.categorias || []).map((c) => c.id));
      for (const t of cap.tetosCompartilhados || []) {
        if (!Number.isFinite(t.teto)) erros.push(`Teto compartilhado ${t.id || '?'} sem "teto".`);
        for (const id of t.categorias || []) if (!doCap.has(id)) erros.push(`Teto compartilhado ${t.id || '?'} aponta para categoria fora do capítulo: ${id}`);
      }
      for (const c of cap.categorias || []) {
        if (!c.id) { erros.push(`Categoria sem "id" em ${cap.nome || cap.id}`); continue; }
        if (cats.has(c.id)) erros.push(`Id de categoria repetido: ${c.id}`);
        cats.add(c.id);
        if (!CALCULOS.includes(c.calculo)) erros.push(`Categoria ${c.id}: "calculo" deve ser ${CALCULOS.join(', ')}.`);
        const ids = new Set();
        for (const x of [...(c.classes || []), ...(c.base || []), ...(c.baseOuBonus || []), ...(c.bonus || []), ...(c.criterios || [])]) {
          if (!x.id) erros.push(`Categoria ${c.id}: classe, base, bônus ou critério sem "id".`);
          else if (ids.has(x.id)) erros.push(`Categoria ${c.id}: id repetido ${x.id}.`);
          ids.add(x.id);
          if (!x.porQualis && !Number.isFinite(x.creditos)) erros.push(`Categoria ${c.id}, ${x.id}: precisa de "creditos".`);
        }
        const secoes = new Set((c.secoes || []).map((x) => x.id));
        for (const cl of c.classes || []) if (cl.secao && !secoes.has(cl.secao)) erros.push(`Categoria ${c.id}, classe ${cl.id}: seção inexistente ${cl.secao}.`);
        if (['classe', 'cumulativo'].includes(c.calculo) && !(c.classes || []).length) erros.push(`Categoria ${c.id}: precisa de "classes".`);
        if (c.calculo === 'baseBonus' && !(c.base || []).length) erros.push(`Categoria ${c.id}: precisa de "base".`);
        if (c.calculo === 'horas' && !Number.isFinite(c.horasPorCredito)) erros.push(`Categoria ${c.id}: precisa de "horasPorCredito".`);
        if (c.calculo === 'edicao' && !(c.criterios || []).length) erros.push(`Categoria ${c.id}: precisa de "criterios".`);
      }
    }
  }
  for (const k of ['disciplina', 'atividade', 'producao']) {
    if (!Array.isArray(r.situacoes?.[k]) || !r.situacoes[k].length) erros.push(`"situacoes.${k}" deve ser uma lista não vazia.`);
  }
  return erros;
}

const api = { migrarDisciplina, migrarProducao, migrarPlano, parseSemestre, semestreDeIndice, compararSemestres, posicaoNoCurso, situacao, contaNoModo, categoriaProducao, valorProducao, creditosDaProducao, calcularProducoes, arvoreProducao, elegibilidadeProducao, avaliar, validarRegras, MODOS };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else raiz.PPGES = api;
})(typeof window !== 'undefined' ? window : globalThis);
