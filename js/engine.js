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

const fmtNum = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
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

// ---------- Produções (IN III atualizada, Anexo I) ----------
// Hierarquia: tetoGlobal > capítulo > teto compartilhado > categoria > seção > item (base, bônus, teto por item).
// Segue o cálculo de referência da especificação (norma-in-iii-2026/calculo-referencia.js).
const r2 = (v) => Math.round(v * 1e6) / 1e6; // só corta lixo de ponto flutuante, não arredonda créditos

const CALCULOS = ['classe', 'baseBonus', 'cumulativo', 'horas', 'edicao', 'conselho', 'externo'];
const ACUMULOS = ['soma', 'maior', 'curso'];

function indexarProducao(P) {
  const cats = {};
  for (const cap of P?.capitulos || []) for (const c of cap.categorias || []) cats[c.id] = { cat: c, cap };
  return cats;
}

// { cap, cat } da categoria, ou null.
function categoriaProducao(regras, id) {
  return indexarProducao(regras.producao)[id] || null;
}

// Categorias que o aluno pode lançar como produção (o estágio em docência tem componente próprio).
function categoriasProducao(regras) {
  return (regras.producao?.capitulos || []).map((cap) => ({ cap, categorias: (cap.categorias || []).filter((c) => c.calculo !== 'externo') }))
    .filter((x) => x.categorias.length);
}

// 1) Elegibilidade: vínculo, autoria e prazo (IN III, Art. 2º; Anexo I, Art. 1º).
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
  if (!opts.semAvisoPrazo && pos != null && pos > (opts.duracaoMaxSemestres || 4)) avisos.push('Depois do período regular do curso (IN III, Art. 2º)');
  if (cat.autoria === 'orientador' && !anterior && a.comOrientador === false) return { ok: false, avisos: ['Precisa ser em coautoria com o orientador (IN III, Art. 2º, § 1º)'] };
  if (cat.autoria === 'orientador-computacao' && (a.comOrientador === false || a.computacao === false)) return { ok: false, avisos: ['Produção tecnológica precisa ser com o orientador e relacionada à Computação (IN III, Art. 2º, § 1º)'] };
  return { ok: true, avisos };
}

// Soma bônus marcados. Os que o item diz que vieram do mesmo ato contam uma vez, pelo maior (Anexo I, Art. 6º, § 1º; Art. 13, § 3º).
function somarBonus(lista, marcados, mesmoAto) {
  const val = Object.fromEntries((lista || []).map((b) => [b.id, b.creditos]));
  const sel = [...new Set(marcados || [])].filter((id) => id in val);
  const juntos = sel.filter((id) => (mesmoAto || []).includes(id));
  let soma = sel.filter((id) => !juntos.includes(id)).reduce((s, id) => s + val[id], 0);
  if (juntos.length) soma += Math.max(...juntos.map((id) => val[id]));
  return soma;
}

// 2) Valor de um item antes dos tetos acima dele (classe ou faixa, fatores, bônus, teto por item, percentual).
function valorItemProducao(cat, item) {
  const avisos = [];
  const classes = item.classes || [];
  let v = 0;
  switch (cat.calculo) {
    case 'classe': {
      const c = (cat.classes || []).find((x) => x.id === classes[0]);
      if (!c) return { v: 0, avisos: ['Classe não informada'] };
      v = c.porQualis ? (c.porQualis[item.qualis] ?? c.outros) : c.creditos;
      for (const f of cat.fatores || []) if ((item.fatores || []).includes(f.id)) v *= f.fator; // cada fator uma vez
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
        if (c.requer && !item[c.requer]) { avisos.push(`${c.nome}: falta comprovar a tração`); continue; }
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
      return { v: 0, avisos: [] }; // horas e edicao são calculadas no curso
  }
  if (cat.tetoPorItem != null && v > cat.tetoPorItem) { avisos.push(`Limitado a ${cat.tetoPorItem} por item`); v = cat.tetoPorItem; }
  if (cat.distribuiCoautores && item.percentual != null && item.percentual !== '') v *= Math.min(100, num(item.percentual)) / 100;
  return { v: r2(v), avisos };
}

// Valor de uma produção sozinha (sem os tetos do curso), para mostrar na tela.
function valorProducao(regras, item) {
  const ref = categoriaProducao(regras, item.categoria);
  if (!ref) return 0;
  if (ref.cat.calculo === 'horas' || ref.cat.calculo === 'edicao') return calcularProducoes(regras.producao, [{ ...item, semestre: item.semestre }], {}).porItem[item.id]?.bruto || 0;
  return valorItemProducao(ref.cat, item).v;
}

// Calcula as produções que contam: valor de cada item, acúmulo por categoria e tetos em cascata.
// opts: { ingresso, duracaoMaxSemestres, estagio (créditos de estágio contabilizados), semAvisoPrazo }
function calcularProducoes(P, producoes, opts = {}) {
  const cats = indexarProducao(P);
  const porItem = {};
  const reg = (id) => (porItem[id] ||= { bruto: 0, contabilizado: 0, avisos: [] });
  const ordem = (producoes || []).map((p, i) => ({ p, i }))
    .sort((a, b) => ((parseSemestre(a.p.semestre)?.indice ?? 1e9) - (parseSemestre(b.p.semestre)?.indice ?? 1e9)) || a.i - b.i)
    .map((x) => x.p);

  const validos = [];
  for (const p of ordem) {
    const r = reg(p.id);
    const ref = cats[p.categoria];
    if (!ref) { r.avisos.push('Categoria não existe nas regras'); continue; }
    const e = elegibilidadeProducao(P, ref.cat, p, opts);
    r.avisos.push(...e.avisos);
    if (!e.ok) continue;
    const { v, avisos } = valorItemProducao(ref.cat, p);
    r.bruto = v;
    r.avisos.push(...avisos);
    validos.push(p);
  }

  // 3) Mesmo item (revisões, novo depósito, livro e capítulo do mesmo livro, benchmark e dados): fica a maior pontuação.
  const porId = Object.fromEntries(validos.map((q) => [q.id, q]));
  const raiz = (p) => { let x = p, n = 0; while (x.mesmoItemDe && porId[x.mesmoItemDe] && n++ < 50) x = porId[x.mesmoItemDe]; return x.id; };
  const gruposMesmo = {};
  for (const p of validos) (gruposMesmo[raiz(p)] ||= []).push(p);
  const fora = new Set();
  for (const g of Object.values(gruposMesmo)) {
    if (g.length < 2) continue;
    const melhor = g.reduce((m, p) => (porItem[p.id].bruto > porItem[m.id].bruto ? p : m), g[0]);
    for (const p of g) if (p !== melhor) { fora.add(p.id); porItem[p.id].avisos.push('Integra o mesmo item de outra produção; conta só a maior pontuação (Anexo I, Art. 5º, § 1º)'); }
  }
  const ativos = validos.filter((p) => !fora.has(p.id));

  // 4) Acúmulo por categoria: soma, só o maior, horas somadas no curso ou critérios por edição.
  const valorCategoria = {};
  const porCat = {};
  for (const p of ativos) (porCat[p.categoria] ||= []).push(p);
  for (const [cid, lista] of Object.entries(porCat)) {
    const { cat } = cats[cid];
    if (cat.calculo === 'horas' || cat.calculo === 'edicao') {
      // Valor acumulado no curso depois de cada item; cada item recebe o acréscimo que trouxe.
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
          for (const c of cat.criterios || []) {
            if (!sel.has(c.id)) continue;
            if ((cat.criterios || []).some((x) => x.substitui === c.id && sel.has(x.id))) continue; // trabalho com artigo já inclui a apresentação (Art. 19, IV)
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

  // 5) Tetos em cascata, na ordem dos semestres: seção > categoria > teto compartilhado > capítulo > global.
  const usado = { cat: {}, secao: {}, compart: {}, cap: {} };
  const tetoGlobal = Math.max(0, (P.tetoGlobal ?? Infinity) - (P.estagioContaNoTeto ? num(opts.estagio) : 0));
  let total = 0;
  const aplicar = (v, chave, mapa, teto, rotulo, r) => {
    if (teto == null) return v;
    const resta = Math.max(0, teto - (mapa[chave] || 0));
    if (v > resta) { r.avisos.push(`Contam ${r2(resta)}: teto de ${teto} em ${rotulo}`); return resta; }
    return v;
  };
  for (const p of ativos) {
    const { cat, cap } = cats[p.categoria];
    const r = porItem[p.id];
    let v = valorCategoria[p.id] || 0;
    const classe = (cat.classes || []).find((c) => c.id === (p.classes || [])[0]);
    const sec = classe?.secao && (cat.secoes || []).find((s) => s.id === classe.secao);
    if (sec) v = aplicar(v, `${cat.id}:${sec.id}`, usado.secao, sec.teto, `${cat.nome} ${sec.nome}`, r);
    v = aplicar(v, cat.id, usado.cat, cat.teto, cat.nome, r);
    const comp = (cap.tetosCompartilhados || []).find((t) => t.categorias.includes(cat.id));
    const nomeComp = comp && comp.categorias.map((id) => cats[id]?.cat.nome || id).join(' + ');
    if (comp) v = aplicar(v, comp.id, usado.compart, comp.teto, nomeComp, r);
    v = aplicar(v, cap.id, usado.cap, cap.teto, cap.nome, r);
    v = aplicar(v, 'g', { g: total }, tetoGlobal, 'aproveitamento total', r);
    v = r2(v);
    if (sec) usado.secao[`${cat.id}:${sec.id}`] = r2((usado.secao[`${cat.id}:${sec.id}`] || 0) + v);
    usado.cat[cat.id] = r2((usado.cat[cat.id] || 0) + v);
    if (comp) usado.compart[comp.id] = r2((usado.compart[comp.id] || 0) + v);
    usado.cap[cap.id] = r2((usado.cap[cap.id] || 0) + v);
    total = r2(total + v);
    r.contabilizado = v;
  }
  return { total, tetoDisponivel: tetoGlobal, porItem, porCategoria: usado.cat, porCapitulo: usado.cap, porSecao: usado.secao, porCompartilhado: usado.compart };
}

// ---------- Migração de planos salvos com as regras antigas (tipo + créditos) ----------
const QUALIS_SUPERIORES = ['A1', 'A2', 'A3', 'A4'];
const MIGRACAO_TIPOS = {
  'artigo-periodico': () => ({ categoria: 'artigo', classes: ['internacional'] }),
  'artigo-evento': (p, sup) => ({ categoria: 'artigo', classes: [sup.includes(p.qualis) ? 'internacional' : 'nacional-principal'] }),
  software: () => ({ categoria: 'software', classes: [] }),
  patente: () => ({ categoria: 'patente', classes: ['patente'] }),
  'relatorio-tecnico': () => ({ categoria: 'documento-tecnico', classes: ['relatorio'] }),
  'material-didatico': () => ({ categoria: 'documento-tecnico', classes: ['manual'] }),
  'produto-processo': () => ({ categoria: 'produto-tecnologico', classes: [] }),
  'representacao-discente': () => ({ categoria: 'representacao', classes: ['representacao-discente'] }),
  'organizacao-evento': () => ({ categoria: 'organizacao-evento', classes: ['organizacao'] }),
};

// Converte uma produção do formato antigo. Não altera o objeto recebido.
// O item convertido ganha "migrado: true" para a tela pedir revisão.
function migrarProducao(p, regras) {
  if (!p || typeof p !== 'object' || p.categoria || !p.tipo) return p;
  const conv = MIGRACAO_TIPOS[p.tipo];
  const { tipo, creditos, ...resto } = p;
  const novo = { ...resto, tipoAntigo: tipo, migrado: true };
  if (creditos !== undefined && creditos !== '') novo.creditosAntigos = creditos;
  if (conv) Object.assign(novo, conv(p, regras?.qualis?.superiores || QUALIS_SUPERIORES));
  else novo.categoria = '';
  return novo;
}
// Disciplinas salvas com um id antigo do catálogo (ex.: ES-ADVERSARIAL, hoje AL5175) passam ao id atual.
function migrarDisciplinas(lista, regras) {
  const atual = new Set((regras?.catalogo || []).map((d) => d.id));
  const porAntigo = {};
  for (const d of regras?.catalogo || []) for (const a of d.idsAntigos || []) porAntigo[a] = d;
  return (lista || []).map((x) => {
    const novo = x && x.catalogoId && !atual.has(x.catalogoId) && porAntigo[x.catalogoId];
    return novo ? { ...x, catalogoId: novo.id, codigo: x.codigo || novo.codigo } : x;
  });
}

function migrarProducoes(lista, regras) {
  let migradas = 0;
  const producoes = (lista || []).map((p) => { const n = migrarProducao(p, regras); if (n !== p) migradas++; return n; });
  return { producoes, migradas };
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
  const cats = indexarProducao(P);
  const supQualis = regras.qualis?.superiores || [];
  const prods = (plano.producoes || []).map((p) => migrarProducao(p, regras));
  const contam = [];
  let publicacao = null;
  for (const p of [...prods].sort((a, b) => compararSemestres(a.semestre, b.semestre))) {
    const sit = situacao(regras, 'producao', p.situacao);
    reg(p.id);
    verificarSemestre(p, p.titulo || 'Produção', true);
    const ref = cats[p.categoria];
    const publicada = modo === MODOS.atual ? (sit.publicada || sit.concluida) : sit.conta;
    if (!publicacao && publicada && ref && p.vinculado !== false && p.autoria?.comOrientador !== false) {
      if (p.categoria === 'artigo' && supQualis.includes(p.qualis)) publicacao = p;
      else if (p.categoria !== 'artigo' && p.relevante) publicacao = p;
    }
    if (contaNoModo(sit, modo)) contam.push(p);
  }
  const calc = calcularProducoes(P, contam, { ingresso, duracaoMaxSemestres: maxSem, estagio: est.soma, semAvisoPrazo: true });
  let informadoProd = 0;
  for (const p of contam) {
    const r = reg(p.id), c = calc.porItem[p.id];
    r.conta = true;
    r.informado = c.bruto;
    r.contabilizado = c.contabilizado;
    r.avisos.push(...c.avisos);
    informadoProd = r2(informadoProd + c.bruto);
  }
  const totalProd = calc.total;
  if (prods.length) {
    const tetoTxt = P.estagioContaNoTeto && est.soma ? ` (${P.tetoGlobal} menos ${est.soma} de estágio)` : '';
    checks.push({
      id: 'producao', secao: 'limites', nome: 'Créditos por produção (IN III)',
      atual: totalProd, alvo: calc.tetoDisponivel, unidade: 'créditos', limite: true,
      ok: true, informado: informadoProd, fonte: P.fonteTetoGlobal,
      detalhe: informadoProd > totalProd ? `${fmtNum(informadoProd)} informados, ${fmtNum(totalProd)} contam${tetoTxt}.` : `Limite máximo${tetoTxt}, não é obrigatório.`,
    });
    // Um check por nível com teto que tem produção lançada: capítulo, teto compartilhado, categoria e seção.
    const usadas = new Set(contam.map((p) => p.categoria).filter((id) => cats[id]));
    const lim = (id, nome, atual, alvo, fonte, nivel) => checks.push({ id, secao: 'limites', nivel, nome, atual: atual || 0, alvo, unidade: 'créditos', limite: true, ok: true, fonte });
    for (const cap of P.capitulos || []) {
      const catsCap = (cap.categorias || []).filter((c) => usadas.has(c.id));
      if (!catsCap.length) continue;
      if (cap.teto != null) lim(`producao-cap-${cap.id}`, cap.nome, calc.porCapitulo[cap.id], cap.teto, cap.fonte, 'capitulo');
      for (const t of cap.tetosCompartilhados || []) {
        if (!t.categorias.some((id) => usadas.has(id))) continue;
        lim(`producao-comp-${t.id}`, `${t.categorias.map((id) => cats[id]?.cat.nome || id).join(' + ')} (teto compartilhado)`, calc.porCompartilhado[t.id], t.teto, t.fonte, 'compartilhado');
      }
      for (const c of catsCap) {
        if (c.teto != null) lim(`producao-cat-${c.id}`, c.nome, calc.porCategoria[c.id], c.teto, c.fonte, 'categoria');
        for (const s of c.secoes || []) {
          const temItem = contam.some((p) => p.categoria === c.id && (c.classes || []).find((k) => k.id === (p.classes || [])[0])?.secao === s.id);
          if (temItem && s.teto != null) lim(`producao-sec-${c.id}-${s.id}`, `${c.nome} · ${s.nome}`, calc.porSecao[`${c.id}:${s.id}`], s.teto, s.fonte, 'secao');
        }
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
    modo, checks, avisos, itens, porSemestre,
    totais: { total, disciplinas: totalDisc, estagio: est.soma, seminario: sem.soma, producao: totalProd, porGrupo, aproveitado },
    concluido: obrigatorios.every((c) => c.ok),
    pendentes: obrigatorios.filter((c) => !c.ok).length,
  };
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
  if (!P || !Array.isArray(P.capitulos) || !P.capitulos.length) erros.push('"producao.capitulos" deve ser uma lista não vazia (formato da IN III atualizada).');
  else {
    if (P.tetoGlobal != null && !(Number.isFinite(P.tetoGlobal) && P.tetoGlobal >= 0)) erros.push('"producao.tetoGlobal" deve ser um número ou null.');
    const nn = (v) => v == null || (Number.isFinite(v) && v >= 0);
    const caps = new Set(), cats = new Set();
    for (const cap of P.capitulos) {
      if (!cap.id) erros.push(`Capítulo de produção sem "id": ${cap.nome || '?'}`);
      else if (caps.has(cap.id)) erros.push(`Id de capítulo repetido: ${cap.id}`);
      caps.add(cap.id);
      if (!nn(cap.teto)) erros.push(`Capítulo ${cap.id}: "teto" deve ser um número ou null.`);
      const idsCap = new Set((cap.categorias || []).map((c) => c.id));
      for (const t of cap.tetosCompartilhados || []) {
        if (!Number.isFinite(t.teto)) erros.push(`Capítulo ${cap.id}: teto compartilhado ${t.id || '?'} sem "teto".`);
        for (const id of t.categorias || []) if (!idsCap.has(id)) erros.push(`Capítulo ${cap.id}: teto compartilhado aponta para categoria inexistente: ${id}`);
      }
      for (const c of cap.categorias || []) {
        const q = `Categoria ${c.id || c.nome || '?'}`;
        if (!c.id) erros.push(`Categoria sem "id" em ${cap.nome || cap.id}`);
        else if (cats.has(c.id)) erros.push(`Id de categoria repetido: ${c.id}`);
        cats.add(c.id);
        if (!CALCULOS.includes(c.calculo)) erros.push(`${q}: "calculo" deve ser um de ${CALCULOS.join(', ')}.`);
        if (c.acumulo != null && !ACUMULOS.includes(c.acumulo)) erros.push(`${q}: "acumulo" deve ser um de ${ACUMULOS.join(', ')}.`);
        for (const k of ['teto', 'tetoBase', 'tetoBonus', 'tetoPorItem']) if (!nn(c[k])) erros.push(`${q}: "${k}" deve ser um número ou null.`);
        const secoes = new Set((c.secoes || []).map((s) => s.id));
        const idsC = new Set();
        for (const k of ['classes', 'base', 'baseOuBonus', 'bonus', 'criterios']) {
          for (const x of c[k] || []) {
            if (!x.id) erros.push(`${q}: item sem "id" em "${k}".`);
            else if (idsC.has(`${k}:${x.id}`)) erros.push(`${q}: id repetido em "${k}": ${x.id}`);
            idsC.add(`${k}:${x.id}`);
            if (x.porQualis ? !Number.isFinite(x.outros) : !Number.isFinite(x.creditos)) erros.push(`${q}: "${x.id}" precisa de "creditos"${x.porQualis ? ' (ou "outros")' : ''}.`);
            if (x.secao && !secoes.has(x.secao)) erros.push(`${q}: classe ${x.id} aponta para seção inexistente: ${x.secao}`);
          }
        }
        if ((c.calculo === 'classe' || c.calculo === 'cumulativo') && !(c.classes || []).length) erros.push(`${q}: cálculo "${c.calculo}" precisa de "classes".`);
        if (c.calculo === 'baseBonus' && !(c.base || []).length && !(c.baseOuBonus || []).length) erros.push(`${q}: cálculo "baseBonus" precisa de "base".`);
        if (c.calculo === 'horas' && !(Number.isFinite(c.horasPorCredito) && c.horasPorCredito > 0)) erros.push(`${q}: cálculo "horas" precisa de "horasPorCredito".`);
        if (c.calculo === 'edicao' && !(c.criterios || []).some((x) => x.id === 'participacao')) erros.push(`${q}: cálculo "edicao" precisa do critério "participacao".`);
      }
    }
  }
  for (const k of ['disciplina', 'atividade', 'producao']) {
    if (!Array.isArray(r.situacoes?.[k]) || !r.situacoes[k].length) erros.push(`"situacoes.${k}" deve ser uma lista não vazia.`);
  }
  return erros;
}

const api = { parseSemestre, semestreDeIndice, compararSemestres, posicaoNoCurso, situacao, contaNoModo, categoriaProducao, categoriasProducao, valorProducao, valorItemProducao, elegibilidadeProducao, calcularProducoes, migrarProducao, migrarProducoes, migrarDisciplinas, avaliar, validarRegras, MODOS };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else raiz.PPGES = api;
})(typeof window !== 'undefined' ? window : globalThis);
