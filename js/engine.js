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

function tipoProducao(regras, tipoId) {
  for (const g of regras.producao?.grupos || []) {
    const t = (g.tipos || []).find((t) => t.id === tipoId);
    if (t) return { grupo: g, tipo: t };
  }
  return null;
}

// Créditos que uma produção vale pela configuração do seu tipo.
function creditosDaProducao(regras, item) {
  const ref = tipoProducao(regras, item.tipo);
  if (!ref) return num(item.creditos);
  const c = ref.tipo.creditos || { modo: 'editavel' };
  if (c.modo === 'fixo') return num(c.valor);
  if (c.modo === 'qualis') return num(c.tabela?.[item.qualis]);
  let v = item.creditos === undefined || item.creditos === '' ? num(c.padrao) : num(item.creditos);
  if (c.min != null && v < c.min) v = c.min;
  if (c.max != null && v > c.max) v = c.max;
  return v;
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

  // --- Produções ---
  const P = regras.producao || { grupos: [] };
  const usadoGrupo = {}, usadoTipo = {}, itensTipo = {}, informadoGrupo = {};
  let totalProd = 0, informadoProd = 0, publicacao = null;
  const prods = [...(plano.producoes || [])].sort((a, b) => compararSemestres(a.semestre, b.semestre));
  for (const p of prods) {
    const sit = situacao(regras, 'producao', p.situacao);
    const r = reg(p.id);
    const ref = tipoProducao(regras, p.tipo);
    verificarSemestre(p, p.titulo || 'Produção', true);
    if (!ref) { r.avisos.push('Tipo de produção não existe nas regras'); continue; }
    const { grupo, tipo } = ref;

    const publicada = modo === MODOS.atual ? (sit.publicada || sit.concluida) : sit.conta;
    if (!publicacao && publicada) {
      if (tipo.contaPublicacao && (regras.qualis?.superiores || []).includes(p.qualis)) publicacao = p;
      else if (!tipo.qualis && p.relevante) publicacao = p;
    }

    if (!contaNoModo(sit, modo)) continue;
    const c = creditosDaProducao(regras, p);
    r.informado = c;
    informadoProd += c;
    informadoGrupo[grupo.id] = (informadoGrupo[grupo.id] || 0) + c;
    r.conta = true;
    const limites = [];
    if (tipo.maxItens != null && (itensTipo[tipo.id] || 0) >= tipo.maxItens) {
      r.avisos.push(`Limite de ${tipo.maxItens} item(ns) do tipo "${tipo.nome}" já atingido`);
      r.contabilizado = 0;
      continue;
    }
    itensTipo[tipo.id] = (itensTipo[tipo.id] || 0) + 1;
    let v = c;
    if (tipo.maxCreditos != null) { const resta = Math.max(0, tipo.maxCreditos - (usadoTipo[tipo.id] || 0)); if (v > resta) { v = resta; limites.push(`tipo (${tipo.maxCreditos})`); } }
    if (grupo.maxCreditos != null) { const resta = Math.max(0, grupo.maxCreditos - (usadoGrupo[grupo.id] || 0)); if (v > resta) { v = resta; limites.push(`grupo "${grupo.nome}" (${grupo.maxCreditos})`); } }
    if (P.maxCreditos != null) { const resta = Math.max(0, P.maxCreditos - totalProd); if (v > resta) { v = resta; limites.push(`total de produções (${P.maxCreditos})`); } }
    if (limites.length) r.avisos.push(`Contam ${v} de ${c} créditos: limite de ${limites.join(', ')}`);
    r.contabilizado = v;
    usadoTipo[tipo.id] = (usadoTipo[tipo.id] || 0) + v;
    usadoGrupo[grupo.id] = (usadoGrupo[grupo.id] || 0) + v;
    totalProd += v;
  }
  if (informadoProd > 0 || prods.length) {
    checks.push({
      id: 'producao', secao: 'limites', nome: 'Créditos por produção',
      atual: totalProd, alvo: P.maxCreditos, unidade: 'créditos', limite: true,
      ok: true, informado: informadoProd, fonte: P.fonte,
      detalhe: informadoProd > totalProd ? `${informadoProd} informados, ${totalProd} contam.` : 'Limite máximo, não é obrigatório.',
    });
    for (const g of P.grupos || []) {
      if (g.maxCreditos == null || !informadoGrupo[g.id]) continue;
      checks.push({
        id: `producao-${g.id}`, secao: 'limites', nome: g.nome,
        atual: usadoGrupo[g.id] || 0, alvo: g.maxCreditos, unidade: 'créditos', limite: true,
        ok: true, informado: informadoGrupo[g.id], fonte: g.fonte,
      });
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
  const tipos = new Set();
  for (const g of r.producao?.grupos || []) {
    if (!g.id) erros.push(`Grupo de produção sem "id": ${g.nome || '?'}`);
    for (const t of g.tipos || []) {
      if (!t.id) erros.push(`Tipo de produção sem "id" em ${g.nome}`);
      else if (tipos.has(t.id)) erros.push(`Id de tipo de produção repetido: ${t.id}`);
      tipos.add(t.id);
      const m = t.creditos?.modo;
      if (!['fixo', 'editavel', 'qualis'].includes(m)) erros.push(`Tipo ${t.id}: "creditos.modo" deve ser fixo, editavel ou qualis.`);
      if (m === 'fixo' && !Number.isFinite(t.creditos.valor)) erros.push(`Tipo ${t.id}: modo fixo precisa de "valor".`);
      if (m === 'qualis' && typeof t.creditos.tabela !== 'object') erros.push(`Tipo ${t.id}: modo qualis precisa de "tabela".`);
    }
  }
  for (const k of ['disciplina', 'atividade', 'producao']) {
    if (!Array.isArray(r.situacoes?.[k]) || !r.situacoes[k].length) erros.push(`"situacoes.${k}" deve ser uma lista não vazia.`);
  }
  return erros;
}

const api = { parseSemestre, semestreDeIndice, compararSemestres, posicaoNoCurso, situacao, contaNoModo, tipoProducao, creditosDaProducao, avaliar, validarRegras, MODOS };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else raiz.PPGES = api;
})(typeof window !== 'undefined' ? window : globalThis);
