// Planejador do mestrado, versão 2: telas, estado e eventos.
// Usa o mesmo motor (js/engine.js) e as mesmas regras (data/regras.js) da versão 1.
{
'use strict';
const E = window.PPGES;
const R = window.REGRAS_PPGES;
const CHAVE = 'ppges-planejador:plano:v1'; // mesma chave da versão 1: o plano salvo continua valendo
const CHAVE_MODO = 'ppges-planejador:modo';
const CHAVE_PALETA = 'ppges-planejador:paleta';
const CHAVE_TEMA = 'ppges-planejador:tema';
const PALETA_PADRAO = 'nevoa';
const PALETAS = [
  { id: 'nevoa', nome: 'Névoa', desc: 'Azul acinzentada (padrão)', cores: ['#edf2f6', '#264d75', '#963f50'] },
  { id: 'suave', nome: 'Suave', desc: 'Clara e neutra', cores: ['#f7f5f3', '#2a6f77', '#a3425b'] },
  { id: 'original', nome: 'Original', desc: 'A primeira, mais forte', cores: ['#ffe3dc', '#0a6870', '#990f3d'] },
  // Outros tons do Névoa: ficam fora do menu, mas valem como PALETA_PADRAO (ver css/estilo.css).
  { id: 'nevoa-atual', nome: 'Névoa (tom anterior)', oculta: true, cores: ['#f3f6f8', '#35648f', '#a24b5b'] },
  { id: 'nevoa-clara', nome: 'Névoa clara', oculta: true, cores: ['#f7f9fb', '#3e6f9a', '#a24b5b'] },
  { id: 'nevoa-ardosia', nome: 'Névoa ardósia', oculta: true, cores: ['#f2f4f5', '#455f75', '#9a4a58'] },
  { id: 'nevoa-lavanda', nome: 'Névoa lavanda', oculta: true, cores: ['#f4f5f9', '#45578e', '#a0475f'] },
];

// ---------- Utilidades ----------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = (o) => JSON.parse(JSON.stringify(o));
const fmt = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10).replace('.', ','));
const cr = (n) => `${fmt(n)} ${n === 1 ? 'crédito' : 'créditos'}`;
const store = {
  ler(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } },
  gravar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
};
const emFrame = (() => { try { return window.self !== window.top; } catch { return true; } })();
const semestreAtual = (d = new Date()) => `${d.getFullYear()}/${d.getMonth() < 6 ? 1 : 2}`;
const ICON = {
  flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4m0 0h11l-2 4 2 4H5"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m7.5 12.5 3 3 6-6.5"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};
const COR_GRUPO = { I: 'var(--g1)', II: 'var(--g2)', III: 'var(--g3)', IV: 'var(--g4)' };
const KIND = {
  disc: { lista: 'disciplinas', cat: 'disciplina', nome: 'Disciplina' },
  est: { lista: 'estagio', cat: 'atividade', nome: R.estagio.nome },
  sem: { lista: 'seminarios', cat: 'atividade', nome: R.seminario.nome },
  prod: { lista: 'producoes', cat: 'producao', nome: 'Produção' },
};
const NOME_CURTO = { est: 'Estágio de Docência', sem: 'Seminário de Andamento' };

// ---------- Estado ----------
const S = { plano: null, exemplo: false, modo: 'plano', res: null, undo: null, verTudo: false };

function planoVazio() {
  return {
    aluno: { nome: '', matricula: '', email: '', orientador: '', coorientador: '', ingresso: '', observacoes: '' },
    disciplinas: [], estagio: [], seminarios: [], producoes: [], requisitos: {}, preferencias: { semestres: 4 },
  };
}
function normalizar(p) {
  const v = planoVazio();
  p = p && typeof p === 'object' ? E.migrarPlano(R, p) : {};
  const lista = (x) => (Array.isArray(x) ? x.filter((i) => i && typeof i === 'object').map((i) => ({ ...i, id: i.id || uid() })) : []);
  return {
    aluno: { ...v.aluno, ...(p.aluno || {}) },
    disciplinas: lista(p.disciplinas), estagio: lista(p.estagio), seminarios: lista(p.seminarios), producoes: lista(p.producoes),
    requisitos: p.requisitos && typeof p.requisitos === 'object' ? p.requisitos : {},
    preferencias: { semestres: 4, ...(p.preferencias || {}) },
  };
}
function temConteudo(p) {
  return !!(p && (p.aluno?.ingresso || p.disciplinas?.length || p.estagio?.length || p.seminarios?.length || p.producoes?.length));
}

// Plano de exemplo: um aluno no fim do 2º semestre, com duas pendências.
function planoExemplo() {
  const atual = E.parseSemestre(semestreAtual());
  const ing = E.semestreDeIndice(atual.indice - 1);
  const s = (n) => E.semestreDeIndice(E.parseSemestre(ing).indice + n - 1);
  const cat = (id, sem, situacao) => { const d = R.catalogo.find((x) => x.id === id); return { id: uid(), catalogoId: d.id, codigo: d.codigo, nome: d.nome, creditos: d.creditos, grupo: d.grupo, semestre: sem, situacao }; };
  const p = planoVazio();
  p.aluno = { ...p.aluno, nome: 'Ana Exemplo', orientador: 'Prof. Orientador Exemplo', ingresso: ing };
  p.disciplinas = [cat('AL5084', s(1), 'aprovada'), cat('AL5082', s(1), 'aprovada'), cat('AL5083', s(2), 'aprovada'), cat('AL5085', s(2), 'cursando')];
  p.estagio = [{ id: uid(), semestre: s(3), creditos: 2, situacao: 'planejada', descricao: 'Turma de graduação' }];
  p.seminarios = [{ id: uid(), semestre: s(2), creditos: 1, horas: 15, situacao: 'concluida', descricao: '' }, { id: uid(), semestre: s(3), creditos: 1, situacao: 'planejada', descricao: '' }];
  p.producoes = [{ id: uid(), categoria: 'software', classes: ['registro'], bonus: [], titulo: 'Ferramenta de apoio à pesquisa', descricao: '', semestre: s(4), situacao: 'planejada' }];
  p.requisitos = { proficiencia: { concluido: true, semestre: s(1) }, qualificacao: { semestre: s(3) }, defesa: { semestre: s(4) }, volume: { semestre: s(4) } };
  return p;
}

function salvar() {
  const el = $('#salvo');
  if (S.exemplo) { el.textContent = 'Exemplo: as mudanças não são salvas'; el.dataset.estado = 'exemplo'; return; }
  const ok = store.gravar(CHAVE, S.plano);
  const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  el.textContent = ok ? `Salvo neste navegador às ${hora}` : 'Este navegador não deixa salvar. Baixe o arquivo do plano.';
  el.dataset.estado = ok ? 'ok' : 'erro';
}
function mudar(fn, { desfazer, msg } = {}) {
  const antes = { plano: clone(S.plano), exemplo: S.exemplo };
  fn(S.plano);
  salvar();
  render();
  if (desfazer) S.undo = antes;
  if (msg) avisar(msg, !!desfazer);
}

// ---------- Semestres ----------
const ingresso = () => S.plano.aluno.ingresso || semestreAtual();
const idx = (s) => E.parseSemestre(s)?.indice;
const pos = (s) => E.posicaoNoCurso(ingresso(), s);
const nSem = () => Math.max(1, Math.min(8, Number(S.plano.preferencias?.semestres) || 4));
function rotuloSem(s) {
  const p = pos(s);
  if (p == null) return 'Sem semestre';
  if (p < 1) return 'Antes do ingresso';
  return `${p}º semestre`;
}
function colunas() {
  const base = idx(ingresso());
  const set = new Set();
  for (let i = 0; i < nSem(); i++) set.add(E.semestreDeIndice(base + i));
  for (const it of itensDoQuadro()) if (it.semestre && idx(it.semestre) != null) set.add(it.semestre);
  const lista = [...set].sort(E.compararSemestres);
  if (itensDoQuadro().some((it) => !it.semestre || idx(it.semestre) == null)) lista.push('');
  return lista;
}
function opcoesSem(sel, { vazio } = {}) {
  const base = idx(ingresso());
  const set = new Set();
  for (let i = base - 2; i <= base + Math.max(5, nSem()); i++) set.add(E.semestreDeIndice(i));
  if (sel && idx(sel) != null) set.add(sel);
  const lista = [...set].sort(E.compararSemestres);
  return (vazio ? `<option value="">${esc(vazio)}</option>` : '') +
    lista.map((s) => `<option value="${s}" ${s === sel ? 'selected' : ''}>${s} · ${rotuloSem(s).toLowerCase()}</option>`).join('');
}
function semestrePadrao() {
  const atual = semestreAtual();
  const p = pos(atual);
  if (p != null && p >= 1 && p <= nSem()) return atual;
  return ingresso();
}

// ---------- Itens ----------
function itensDoQuadro() {
  const p = S.plano;
  const out = [];
  for (const [kind, k] of Object.entries(KIND)) for (const o of p[k.lista]) out.push({ kind, id: o.id, semestre: o.semestre || '', o });
  for (const req of R.requisitos || []) {
    const v = p.requisitos[req.id];
    if (v && (v.semestre || v.concluido)) out.push({ kind: 'req', id: req.id, semestre: v.semestre || '', o: v, req });
  }
  return out;
}
function achar(kind, id) {
  if (kind === 'req') return S.plano.requisitos[id];
  return S.plano[KIND[kind].lista].find((x) => x.id === id);
}
function nomeItem(kind, o, req) {
  if (kind === 'disc') return o.nome || 'Disciplina sem nome';
  if (kind === 'prod') return o.titulo || E.categoriaProducao(R, o.categoria)?.cat.nome || 'Produção';
  if (kind === 'req') return req?.nome || 'Marco';
  return o.descricao ? `${NOME_CURTO[kind]}: ${o.descricao}` : NOME_CURTO[kind];
}
function creditosItem(kind, o) {
  if (kind === 'prod') return E.creditosDaProducao(R, o);
  return Number(String(o.creditos ?? '').replace(',', '.')) || 0;
}
function classeSit(sit) {
  if (sit.concluida) return 'feito';
  if (!sit.conta) return 'ruim';
  if (['cursando', 'andamento', 'submetida', 'aceita'].includes(sit.id)) return 'andamento';
  return '';
}
// o que cada categoria da IN III quer dizer, em palavras simples.
const AJUDA_CAT = {
  artigo: 'Artigo em evento ou periódico, com o orientador. Vale pela abrangência (regional, nacional, internacional) e, no internacional, pelo Qualis.',
  livro: 'Livro inteiro ou capítulo com revisão por pares. Até 8 créditos no curso.',
  'outras-pesquisa': 'Produção de pesquisa que não cabe nas outras. O Conselho define o valor.',
  software: 'Software registrado, publicado em loja de apps ou biblioteca publicada. Conta só o de maior pontuação no curso; bônus por adoção, usuários, prêmio.',
  'base-dados': 'Base aberta, com DOI, licença e documentação. Conta só a de maior pontuação; bônus por uso externo e downloads.',
  protocolo: 'Protocolo, benchmark ou norma aberto e validado por outros. Conta só o de maior pontuação.',
  patente: 'Patente depositada ou concedida, com você como inventor.',
  'documento-tecnico': 'Relatório técnico, manual, guia ou arquitetura de referência. Até 2 créditos no curso.',
  'produto-tecnologico': 'Produto lançado, vendido ou adotado fora da universidade. Conta só o maior, até 8.',
  startup: 'Empresa formalizada, pré-incubada ou com contrato de vesting. Uma empresa por aluno, até 12.',
  extensao: 'Ação de extensão. Conta por horas certificadas: cada 15 h vale 1 crédito, até 4 no curso.',
  wpies: 'Participação no workshop do programa, por edição. Até 5 créditos no curso.',
  projeto: 'Projeto com financiamento ou cooperação com outra instituição. Atividades no PPGES somam até 4.',
  experiencia: 'Mobilidade acadêmica ou estágio técnico. Conta só a maior.',
  gestao: 'Participação em comissão do PPGES. Até 1 crédito.',
  'organizacao-evento': 'Organização de evento do PPGES. Até 1 crédito.',
  representacao: 'Representação discente ou ação de inclusão e equidade. Até 1 crédito.',
  infraestrutura: 'Recurso de pesquisa compartilhado com o grupo. Até 2 créditos.',
  mentoria: 'Mentoria de graduação ou iniciação científica. Até 1 crédito.',
};
const ajudaCat = (id) => (id && AJUDA_CAT[id] ? `${esc(AJUDA_CAT[id])}` : '');

// semestre em que o plano termina (créditos e etapas do título).
function previsao(r) {
  if (S.modo !== 'plano' || !S.plano.aluno.ingresso) return '';
  let acum = 0, fecha = null;
  for (const s of Object.keys(r.porSemestre).sort(E.compararSemestres)) { acum += r.porSemestre[s].total; if (!fecha && acum >= R.creditosTotais) fecha = s; }
  const fim = [fecha, S.plano.requisitos?.defesa?.semestre, S.plano.requisitos?.volume?.semestre].filter(Boolean).sort(E.compararSemestres).pop();
  if (!fim) return '';
  const p = pos(fim), max = R.duracaoMaxSemestres || 4;
  const pend = r.checks.filter((c) => !c.limite && !c.ok).length;
  return `${pend ? `Seu plano vai até o <b>${p}º semestre (${fim})</b>, mas ainda faltam ${pend === 1 ? '1 requisito' : `${pend} requisitos`}.` : `Pelo plano, você integraliza no <b>${p}º semestre (${fim})</b>, ${p <= max ? 'dentro do prazo' : 'depois do prazo'}.`}`;
}

const tagGrupo = (g) => `<span class="tag" style="--c:${COR_GRUPO[g] || 'var(--g4)'}">Grupo ${esc(g)}</span>`;
const tagProd = (o) => { const ref = E.categoriaProducao(R, o.categoria); return `<span class="tag" style="--c:var(--prod)" title="${esc(ref ? `${ref.cap.nome} · ${ref.cat.nome}` : 'Produção')}">${esc(ref ? nomeCurtoCat(ref.cat) : 'Produção')}</span>`; };
const nomeCurtoCat = (cat) => cat.nome.replace(/\s*\(.*\)$/, '').split(' / ')[0];
const tagTipo = (kind) => `<span class="tag" style="--c:var(--${kind})">${kind === 'est' ? 'Estágio' : kind === 'sem' ? 'Seminário' : 'Produção'}</span>`;

// ---------- Render principal ----------
function render() {
  S.res = E.avaliar(R, S.plano, S.modo);
  renderResumo();
  renderQuadro();
  $('#faixa-exemplo').hidden = !S.exemplo;
}

function renderResumo() {
  const r = S.res, t = r.totais, alvo = R.creditosTotais;
  const nome = (S.plano.aluno.nome || '').trim().split(/\s+/)[0];
  const pAtual = pos(semestreAtual());
  const onde = S.plano.aluno.ingresso && pAtual >= 1 ? `você está no ${pAtual}º semestre` : '';
  $('#ola').textContent = [nome ? `Olá, ${nome}` : 'Seu plano', onde].filter(Boolean).join(' · ');
  $('#num-total').textContent = fmt(t.total);
  $('#num-alvo').textContent = alvo;

  const pend = r.checks.filter((c) => !c.limite && !c.ok);
  const falta = Math.max(0, alvo - t.total);
  const reqs = pend.filter((c) => c.id !== 'total').length;
  let frase;
  if (r.concluido) frase = S.modo === 'plano' ? 'Seu plano fecha todos os requisitos para integralizar.' : 'Você já cumpriu todos os requisitos para integralizar.';
  else if (!temItens()) frase = 'Seu plano está vazio. Comece escolhendo as disciplinas do 1º semestre.';
  else if (!falta) frase = `Total de créditos atingido, mas ${reqs === 1 ? 'falta 1 requisito' : `faltam ${reqs} requisitos`}.`;
  else frase = `Faltam ${cr(falta)}${reqs ? ` e ${reqs} ${reqs === 1 ? 'requisito' : 'requisitos'}` : ''} para integralizar.`;
  $('#frase').textContent = frase;
  $('#previsao').innerHTML = previsao(r);

  const comp = [['Disciplinas', t.disciplinas, 'var(--teal)'], ['Estágio', t.estagio, 'var(--est)'], ['Seminário', t.seminario, 'var(--sem)'], ['Produções', t.producao, 'var(--prod)']];
  const escala = Math.max(t.total, alvo);
  const barra = $('#barra');
  barra.innerHTML = comp.filter(([, v]) => v > 0).map(([, v, c]) => `<i style="width:${(v / escala) * 100}%;background:${c}"></i>`).join('') +
    (t.total > alvo ? `<span class="meta" style="left:${(alvo / escala) * 100}%"></span>` : '');
  barra.setAttribute('aria-label', `${fmt(t.total)} de ${alvo} créditos: ` + comp.map(([n, v]) => `${n} ${fmt(v)}`).join(', '));
  $('#legenda').innerHTML = comp.map(([n, v, c]) => `<li style="--c:${c}">${n} <b>${fmt(v)}</b></li>`).join('');

  const ch = (id) => r.checks.find((c) => c.id === id);
  const minis = [ch('grupo-I'), ch('grupo-II'), ch('disciplinas')].filter(Boolean);
  $('#minis').innerHTML = minis.map((c) => `<div class="mini" data-ok="${c.ok}"><p>${c.id === 'disciplinas' ? 'Em disciplinas' : esc(c.nome.replace(/\s*\(.+\)/, ''))}</p><strong>${fmt(c.atual)}<span class="dica"> de ${c.alvo}</span></strong><div class="trilha"><i style="width:${Math.min(100, (c.atual / c.alvo) * 100)}%"></i></div></div>`).join('');

  $('#dica-modo').textContent = S.modo === 'plano'
    ? 'Conta tudo o que está no quadro, menos o que foi reprovado ou cancelado.'
    : 'Conta só o que já foi aprovado, concluído, aproveitado ou validado.';

  // O que falta
  const ol = $('#pendencias');
  if (!pend.length) {
    ol.innerHTML = `<li class="tudo-ok">${ICON.check}<div><strong>Nada pendente</strong><p class="dica">${S.modo === 'plano' ? 'Mantenha o quadro em dia e troque para "Só o concluído" para ver o que já está garantido.' : 'Converse com a secretaria para pedir a integralização.'}</p></div></li>`;
  } else if (!temItens() && S.modo === 'plano') {
    ol.innerHTML = `<li class="pend"><span class="n" aria-hidden="true">1</span><div><strong>Escolha as disciplinas do 1º semestre</strong><p>Depois, esta lista mostra só o que ainda falta, com um atalho para cada coisa.</p></div><button type="button" class="btn pri mini" data-act="add" data-sem="${esc(ingresso())}">Escolher</button></li>`;
  } else {
    const LIM = 4;
    ol.innerHTML = pend.map((c, i) => {
      const a = acaoPendencia(c);
      return `<li class="pend" ${i >= LIM && !S.verTudo ? 'hidden' : ''}><span class="n" aria-hidden="true">${i + 1}</span><div><strong>${esc(a.t)}</strong><p>${esc(a.p)}</p></div><button type="button" class="btn sec mini" data-act="${a.act}" ${a.extra || ''}>${esc(a.b)}</button></li>`;
    }).join('') + (pend.length > LIM && !S.verTudo ? `<li><button type="button" class="btn link" data-act="ver-tudo">Ver mais ${pend.length - LIM}</button></li>` : '');
  }
  $('#titulo-falta').textContent = pend.length ? `O que falta (${pend.length})` : 'O que falta';
  const ok = r.checks.filter((c) => !c.limite && c.ok);
  const det = $('#cumpridos');
  det.hidden = !ok.length;
  det.querySelector('summary').textContent = `${ok.length} ${ok.length === 1 ? 'requisito cumprido' : 'requisitos cumpridos'}`;
  det.querySelector('ul').innerHTML = ok.map((c) => `<li>${esc(c.nome)}${c.unidade ? ` <span>${fmt(c.atual)} de ${c.alvo}</span>` : c.detalhe ? ` <span>${esc(c.detalhe)}</span>` : ''}</li>`).join('');
  renderLimitesProducao();
  const avisos = [...new Set(r.avisos.map((a) => a.texto))];
  $('#avisos').innerHTML = avisos.map((a) => `<li>${esc(a)}</li>`).join('');

  // Barra fixa
  $('#bm-num').textContent = `${fmt(t.total)} de ${alvo} créditos`;
  $('#bm-pend').textContent = pend.length ? `${pend.length} ${pend.length === 1 ? 'pendência' : 'pendências'}` : 'Nada pendente';
}
// Uso de cada teto das produções: global > capítulo > compartilhado > categoria > seção.
function renderLimitesProducao() {
  const det = $('#limites-prod');
  if (!det) return;
  const g = S.res.checks.find((c) => c.id === 'producao');
  det.hidden = !g;
  if (!g) return;
  const uso = (n) => n.teto != null ? `${fmt(n.usado)} de ${n.teto}` : fmt(n.usado);
  const sobra = (n) => n.informado > n.usado ? ` · ${fmt(n.informado)} informados` : '';
  const cheio = (n) => n.teto != null && n.usado >= n.teto ? ' data-cheio="true"' : '';
  det.querySelector('summary').textContent = `Produções: ${fmt(g.atual)} de ${g.alvo} créditos${g.informado > g.atual ? ` (${fmt(g.informado)} informados)` : ''}`;
  const caps = S.res.producao.filter((c) => c.informado > 0);
  det.querySelector('div').innerHTML = `<ul class="arvore">${caps.map((cap) => `<li${cheio(cap)}><strong>${esc(cap.nome)}</strong> <span>${uso(cap)}${sobra(cap)}</span>
    <ul>${cap.compartilhados.filter((t) => t.informado > 0).map((t) => `<li${cheio(t)}>Teto comum de ${esc(t.nome)} <span>${uso(t)}</span></li>`).join('')}
    ${cap.categorias.filter((c) => c.informado > 0).map((c) => `<li${cheio(c)}>${esc(c.nome)} <span>${uso(c)}${sobra(c)}</span>${c.secoes.some((x) => x.informado > 0) ? `<ul>${c.secoes.filter((x) => x.informado > 0).map((x) => `<li${cheio(x)}>${esc(x.nome)} <span>${uso(x)}${sobra(x)}</span></li>`).join('')}</ul>` : ''}</li>`).join('')}</ul></li>`).join('')}</ul>
    <p class="ajuda">${esc(g.detalhe)} ${esc(R.producao.fonteTetoGlobal || '')}.</p>`;
}
const temItens = () => itensDoQuadro().some((i) => i.kind !== 'req');

function acaoPendencia(c) {
  const falta = c.alvo != null && c.atual != null ? Math.max(0, c.alvo - c.atual) : 0;
  const atual = S.modo === 'atual';
  if (c.id === 'total') return { t: `Faltam ${cr(falta)} para chegar a ${c.alvo}`, p: atual ? 'Contando só o que já foi concluído.' : 'Disciplinas, estágio, seminário e produções somam juntos.', act: 'add', b: 'Adicionar' };
  if (c.id.startsWith('grupo-')) {
    const g = c.id.slice(6), gr = R.grupos.find((x) => x.id === g);
    const livre = colunas().filter((x) => x && pos(x) >= pos(semestreAtual()) && pos(x) <= (R.duracaoMaxSemestres || 4)).sort((a, b) => (S.res.porSemestre[a]?.total || 0) - (S.res.porSemestre[b]?.total || 0))[0];
    const nLivre = S.res.porSemestre[livre]?.total || 0;
    const dica = livre && !atual ? ` O ${rotuloSem(livre).toLowerCase()} tem ${cr(nLivre)} ${nLivre === 1 ? 'planejado' : 'planejados'}.` : '';
    return { t: `Faltam ${cr(falta)} no Grupo ${g}`, p: `Mínimo de ${c.alvo} em ${gr?.nome || `Grupo ${g}`}.${dica}`, act: 'add', extra: `data-grupo="${esc(g)}"${livre && !atual ? ` data-sem="${esc(livre)}"` : ''}`, b: 'Ver disciplinas' };
  }
  if (c.id === 'disciplinas') return { t: `Faltam ${cr(falta)} em disciplinas`, p: `Mínimo de ${c.alvo}, sem contar estágio e seminário.`, act: 'add', b: 'Ver disciplinas' };
  if (c.id === 'estagio') return { t: 'Estágio de Docência', p: `De ${R.estagio.min} a ${R.estagio.max} créditos${R.estagio.permiteDispensa ? ', ou dispensa por experiência no ensino superior' : ''}.`, act: 'add', extra: 'data-aba="est"', b: atual ? 'Atualizar' : 'Planejar' };
  if (c.id === 'seminario') return { t: 'Seminário de Andamento', p: `De ${R.seminario.min} a ${R.seminario.max} créditos, 1 a cada ${R.seminario.horasPorCredito} horas certificadas.`, act: 'add', extra: 'data-aba="sem"', b: atual ? 'Atualizar' : 'Planejar' };
  if (c.id === 'publicacao') return { t: 'Publicação para a defesa', p: 'Artigo com o orientador em Qualis A1 a A4, ou produção tecnológica relevante.', act: 'add', extra: 'data-aba="prod"', b: 'Planejar' };
  if (c.id.startsWith('req-')) return { t: c.nome, p: atual ? 'Ainda não concluído.' : 'Escolha o semestre previsto.', act: 'marcos', b: atual ? 'Marcar' : 'Definir' };
  return { t: c.nome, p: c.detalhe || '', act: 'add', b: 'Resolver' };
}

function renderQuadro() {
  const itens = itensDoQuadro();
  const atual = semestreAtual();
  const max = R.duracaoMaxSemestres || 4;
  const arrastar = matchMedia('(pointer: fine)').matches;
  const ordem = { disc: 0, est: 1, sem: 2, prod: 3, req: 4 };
  let acum = 0;
  $('#quadro').innerHTML = colunas().map((s) => {
    const p = pos(s);
    const daqui = itens.filter((i) => (s ? i.semestre === s : !i.semestre || idx(i.semestre) == null)).sort((a, b) => ordem[a.kind] - ordem[b.kind]);
    const soma = s ? S.res.porSemestre[s]?.total || 0 : 0;
    acum += soma;
    const fora = p != null && p > max;
    const titulo = s ? rotuloSem(s) : 'Sem semestre';
    return `<section class="col ${fora ? 'fora' : ''}" data-sem="${esc(s)}" aria-label="${esc(titulo)}${s ? ` (${s})` : ''}">
      <header class="col-cab"><div><h3>${esc(titulo)}${s === atual ? '<span class="selo agora">Agora</span>' : ''}${fora ? '<span class="selo fora">Fora do prazo</span>' : ''}</h3><p>${s ? `${s} · <span class="acum">${fmt(acum)} de ${R.creditosTotais} acumulados</span>` : 'Escolha um semestre para estes itens'}</p></div>
      ${s ? `<div class="cr">${fmt(soma)}<small>${soma === 1 ? 'crédito' : 'créditos'}</small></div>` : ''}</header>
      <ul class="itens">${daqui.length ? daqui.map((i) => cartao(i, arrastar)).join('') : '<li class="vazio">Nada planejado aqui.</li>'}</ul>
      ${s ? `<div class="col-pe"><button type="button" class="btn" data-act="add" data-sem="${s}">+ Adicionar ao ${esc(titulo.toLowerCase())}</button></div>` : ''}
    </section>`;
  }).join('');
}

function cartao(it, arrastar) {
  const { kind, o } = it;
  const info = S.res.itens[kind === 'req' ? `req-${it.id}` : it.id] || {};
  const drag = arrastar ? 'draggable="true"' : '';
  if (kind === 'req') {
    const est = o.concluido ? '<span class="st feito">Concluído</span>' : '<span class="st">Previsto</span>';
    return `<li><button type="button" class="cartao marco" data-act="marcos" data-kind="req" data-id="${esc(it.id)}" ${drag}><span class="nome">${ICON.flag}${esc(it.req.nome)}</span><span class="meta">${est}</span></button></li>`;
  }
  const sit = E.situacao(R, KIND[kind].cat, o.situacao);
  const c = creditosItem(kind, o);
  const conta = info.conta;
  const vale = conta && info.contabilizado < c ? ` · conta ${fmt(info.contabilizado)}` : '';
  const tag = kind === 'disc' ? tagGrupo(o.grupo || R.disciplinas.grupoOutras) : kind === 'prod' ? tagProd(o) : tagTipo(kind);
  const crTxt = sit.dispensa ? 'dispensa' : `${cr(c)}${vale}`;
  const alerta = (info.avisos || []).filter((a) => a !== 'Sem semestre definido');
  const nomeSit = sit.nome.replace(' / cancelada', '');
  return `<li><button type="button" class="cartao ${sit.conta ? '' : 'nao-conta'}" data-act="editar" data-kind="${kind}" data-id="${esc(it.id)}" ${drag} aria-label="${esc(nomeItem(kind, o))}, ${esc(crTxt)}, ${esc(nomeSit)}. Editar">
    <span class="nome">${esc(nomeItem(kind, o))}</span>
    <span class="meta">${tag}<span>${crTxt}</span><span class="st ${classeSit(sit)}">${esc(nomeSit)}</span></span>
    ${alerta.length ? `<span class="alerta">${esc(alerta.join('. '))}</span>` : ''}
  </button></li>`;
}

// ---------- Regras (seção informativa) ----------
function renderRegras() {
  const D = R.disciplinas;
  const g = (id) => R.grupos.find((x) => x.id === id)?.nome || id;
  const cards = [
    [R.creditosTotais, 'créditos no total para integralizar', 'Regimento, Art. 19, I'],
    [D.minimoTotal, `créditos em disciplinas, com pelo menos ${D.minimosPorGrupo.I} no Grupo I (${g('I')}) e ${D.minimosPorGrupo.II} no Grupo II (${g('II')})`, D.fonteMinimosPorGrupo],
    [`${R.estagio.min} a ${R.estagio.max}`, `créditos de ${R.estagio.nome}${R.estagio.codigo ? ` (${R.estagio.codigo})` : ''}${R.estagio.permiteDispensa ? ', com dispensa possível' : ''}`, R.estagio.fonte],
    [`${R.seminario.min} a ${R.seminario.max}`, `créditos de ${R.seminario.nome}${R.seminario.codigo ? ` (${R.seminario.codigo})` : ''}, em até ${R.seminario.maxEdicoes} edições; ${R.seminario.horasPorCredito} horas certificadas valem 1 crédito`, R.seminario.fonte],
    [`até ${R.producao.tetoGlobal}`, `créditos por produções e atividades, com tetos por capítulo, categoria e bônus${R.producao.estagioContaNoTeto ? ', descontado o estágio' : '; o estágio não entra nesse teto'}`, R.producao.fonteTetoGlobal],
    [`até ${D.aproveitamentoMax}`, 'créditos aproveitados de outros cursos', D.fonteAproveitamento],
    [`${R.duracaoMaxSemestres}`, 'semestres de prazo máximo (24 meses)', R.fonteDuracao],
    ['A1 a A4', 'Qualis do artigo exigido para a defesa, ou produção tecnológica relevante', R.requisitoPublicacao.fonte],
  ];
  $('#regras').innerHTML = cards.map(([n, t, f]) => `<div class="regra"><strong>${esc(n)}</strong><p>${esc(t)}</p><small>${esc(f || '')}</small></div>`).join('');
  $('#versao-regras').textContent = `Regras de ${R.versao}: ${R.descricao}. ${R.producao.observacao || ''}`;
}

// ---------- Aviso rápido com desfazer ----------
let tempoToast;
function avisar(txt, comDesfazer) {
  const t = $('#toast');
  $('#toast-txt').textContent = txt;
  $('#toast-btn').hidden = !comDesfazer;
  t.classList.add('on');
  clearTimeout(tempoToast);
  tempoToast = setTimeout(() => t.classList.remove('on'), comDesfazer ? 8000 : 3500);
}
$('#toast-btn').addEventListener('click', () => {
  if (!S.undo) return;
  S.plano = S.undo.plano; S.exemplo = S.undo.exemplo; S.undo = null;
  salvar(); render();
  avisar('Desfeito.');
});

// ---------- Folhas (dialog) ----------
const dlg = $('#dlg');
function abrir({ titulo, sub = '', corpo, pe = '', abas = '' }) {
  dlg.innerHTML = `<form id="fform" novalidate>
    <div class="f-cab"><div><h2 id="dlg-titulo">${titulo}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button type="button" class="btn icone" data-fechar aria-label="Fechar">${ICON.x}</button></div>
    ${abas}
    <div class="f-corpo">${corpo}</div>
    ${pe ? `<div class="f-pe">${pe}</div>` : ''}
  </form>`;
  dlg.onclick = dlg.onsubmit = dlg.oninput = dlg.onchange = null;
  delete dlg.dataset.item;
  if (!dlg.open) dlg.showModal();
  const foco = dlg.querySelector('[autofocus]');
  if (foco) foco.focus();
  return dlg;
}
const fechar = () => dlg.open && dlg.close();
dlg.addEventListener('click', (e) => {
  if (e.target === dlg || e.target.closest('[data-fechar]')) fechar();
}, true);

const radiosSit = (cat, sel, nome = 'situacao', filtro = () => true) => `<fieldset class="campo" style="border:0;padding:0;margin:0"><legend class="rot" style="padding:0;margin-bottom:6px">Situação</legend><div class="situ">${
  R.situacoes[cat].filter(filtro).map((s) => `<label><input type="radio" name="${nome}" value="${s.id}" ${s.id === (sel || R.situacoes[cat][0].id) ? 'checked' : ''}><span>${esc(s.nome)}</span></label>`).join('')}</div></fieldset>`;
const val = (f, n) => f.elements[n]?.value ?? '';

// ----- Adicionar -----
const ABAS = [['disc', 'Disciplina'], ['est', 'Estágio'], ['sem', 'Seminário'], ['prod', 'Produção']];
function abrirAdicionar({ sem, aba = 'disc', grupo = '' } = {}) {
  const estado = { sem: sem || semestrePadrao(), aba, grupo, busca: '', outra: false };
  const desenhar = () => {
    const abas = `<div class="abas" role="group" aria-label="Tipo de item">${ABAS.map(([k, n]) => `<button type="button" data-aba="${k}" aria-pressed="${k === estado.aba}">${n}</button>`).join('')}</div>`;
    let corpo = `<label class="campo"><span>Em qual semestre?</span><select name="sem" id="add-sem">${opcoesSem(estado.sem)}</select></label>`;
    let pe = '';
    if (estado.aba === 'disc' && !estado.outra) {
      corpo += `<label class="campo"><span>Buscar disciplina</span><input type="search" name="busca" id="add-busca" value="${esc(estado.busca)}" placeholder="Nome ou código" autocomplete="off"></label>
        <div class="chips" role="group" aria-label="Filtrar por grupo">${['', ...R.grupos.map((g) => g.id)].map((g) => `<button type="button" data-grupo="${g}" aria-pressed="${g === estado.grupo}">${g ? `Grupo ${g}` : 'Todos'}</button>`).join('')}</div>
        <div id="lista-cat">${listaCatalogo(estado)}</div>
        <button type="button" class="btn sec" data-outra>Outra disciplina (fora do catálogo ou aproveitada)</button>`;
      pe = '<button type="button" class="btn pri" data-fechar>Pronto</button>';
    } else {
      corpo += formItem(estado.aba === 'disc' ? 'outra' : estado.aba, null);
      pe = `${estado.outra ? '<button type="button" class="btn link esq" data-voltar>Voltar ao catálogo</button>' : ''}<button type="button" class="btn sec" data-fechar>Cancelar</button><button type="submit" class="btn pri">Adicionar</button>`;
    }
    abrir({ titulo: 'Adicionar ao plano', abas, corpo, pe });
    ligar();
    atualizarValor();
  };
  const ligar = () => {
    dlg.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.aba) { estado.aba = b.dataset.aba; estado.outra = false; desenhar(); $(`[data-aba="${estado.aba}"]`, dlg).focus(); }
      else if (b.dataset.grupo !== undefined && b.closest('.chips')) { estado.grupo = b.dataset.grupo; $$('.chips button', dlg).forEach((x) => x.setAttribute('aria-pressed', x === b)); $('#lista-cat').innerHTML = listaCatalogo(estado); }
      else if (b.hasAttribute('data-outra')) { estado.outra = true; desenhar(); }
      else if (b.hasAttribute('data-voltar')) { estado.outra = false; desenhar(); }
      else if (b.dataset.add) {
        const d = R.catalogo.find((x) => x.id === b.dataset.add);
        mudar((p) => p.disciplinas.push({ id: uid(), catalogoId: d.id, codigo: d.codigo, nome: d.nome, creditos: d.creditos, grupo: d.grupo, semestre: estado.sem, situacao: 'planejada' }),
          { desfazer: true, msg: `${d.nome} no ${rotuloSem(estado.sem).toLowerCase()}` });
        $('#lista-cat').innerHTML = listaCatalogo(estado);
        const prox = $('#lista-cat button[data-add]', dlg);
        (prox || $('#add-busca')).focus();
      }
    };
    dlg.oninput = (e) => {
      if (e.target.name === 'busca') { estado.busca = e.target.value; $('#lista-cat').innerHTML = listaCatalogo(estado); }
      if (e.target.name === 'horas') sincronizarHoras();
      if (e.target.name === 'categoria') trocarCategoria();
      else if (e.target.closest('#campos-cat')) atualizarValor();
    };
    dlg.onchange = (e) => {
      if (e.target.name === 'sem') { estado.sem = e.target.value; if ($('#lista-cat')) $('#lista-cat').innerHTML = listaCatalogo(estado); }
    };
    dlg.onsubmit = (e) => {
      e.preventDefault();
      const f = e.target;
      const kind = estado.aba === 'disc' ? 'outra' : estado.aba;
      const novo = lerForm(kind, f, { id: uid(), semestre: estado.sem });
      if (!novo) return;
      const k = kind === 'outra' ? 'disc' : kind;
      mudar((p) => p[KIND[k].lista].push(novo), { desfazer: true, msg: `Adicionado ao ${rotuloSem(estado.sem).toLowerCase()}` });
      fechar();
    };
  };
  desenhar();
}

function listaCatalogo(estado) {
  const q = estado.busca.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const noPlano = new Map(S.plano.disciplinas.filter((d) => d.catalogoId && E.situacao(R, 'disciplina', d.situacao).conta).map((d) => [d.catalogoId, d]));
  const itens = R.catalogo.filter((d) => (!estado.grupo || d.grupo === estado.grupo) &&
    (!q || `${d.nome} ${d.codigo}`.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes(q)));
  if (!itens.length) return '<p class="dica">Nenhuma disciplina com esse nome. Use "Outra disciplina" se ela não estiver no catálogo.</p>';
  const gs = R.grupos.filter((g) => itens.some((d) => d.grupo === g.id));
  return gs.map((g) => `<h3 class="grupo-tit">Grupo ${esc(g.id)}${g.nome !== `Grupo ${g.id}` ? ` · ${esc(g.nome)}` : ''}</h3><ul class="cat">${itens.filter((d) => d.grupo === g.id).map((d) => {
    const ja = noPlano.get(d.id);
    return `<li class="${ja ? 'tem' : ''}"><div><div class="nome">${esc(d.nome)}</div><div class="meta">${tagGrupo(d.grupo)}<span>${cr(d.creditos)}</span>${d.codigo ? `<span>${esc(d.codigo)}</span>` : ''}</div></div>
      ${ja ? `<span class="ja">No plano · ${esc(ja.semestre || 'sem semestre')}</span>` : `<button type="button" class="btn sec mini" data-add="${esc(d.id)}" aria-label="Adicionar ${esc(d.nome)}">Adicionar</button>`}
      ${d.ementa ? `<details><summary>Ementa</summary><p>${esc(d.ementa)}</p></details>` : ''}</li>`;
  }).join('')}</ul>`).join('');
}

// Campos de cada tipo de item (novo ou edição).
function formItem(kind, o) {
  o = o || {};
  if (kind === 'outra' || (kind === 'disc' && !o.catalogoId)) {
    return `<label class="campo"><span>Nome da disciplina</span><input type="text" name="nome" id="f-nome" value="${esc(o.nome)}" required autofocus></label>
      <div class="linha"><label class="campo"><span>Créditos</span><input type="number" name="creditos" id="f-cr" min="1" max="24" step="1" value="${esc(o.creditos ?? 4)}" required></label>
      <label class="campo"><span>Grupo</span><select name="grupo" id="f-grupo">${R.grupos.map((g) => `<option value="${g.id}" ${g.id === (o.grupo || R.disciplinas.grupoOutras) ? 'selected' : ''}>Grupo ${g.id}${g.nome !== `Grupo ${g.id}` ? ` · ${esc(g.nome)}` : ''}</option>`).join('')}</select></label></div>
      ${radiosSit('disciplina', o.situacao)}
      <p class="ajuda">Disciplina cursada em outro programa entra como "Aproveitada" (até ${R.disciplinas.aproveitamentoMax} créditos).</p>`;
  }
  if (kind === 'disc') {
    const d = R.catalogo.find((x) => x.id === o.catalogoId) || {};
    return `<div class="caixa"><div class="meta" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${tagGrupo(o.grupo)}<span>${cr(Number(o.creditos) || 0)}</span>${o.codigo ? `<span>${esc(o.codigo)}</span>` : ''}</div>${d.ementa ? `<p style="margin-top:8px">${esc(d.ementa)}</p>` : '<p style="margin-top:8px" class="ajuda">Ementa não publicada no site do programa.</p>'}</div>
      ${radiosSit('disciplina', o.situacao)}`;
  }
  if (kind === 'est') {
    const c = R.estagio;
    return `<label class="campo"><span>Créditos <small>de ${c.min} a ${c.max}</small></span><input type="number" name="creditos" id="f-cr" min="${c.min}" max="${c.max}" step="1" value="${esc(o.creditos ?? c.min)}"></label>
      ${radiosSit('atividade', o.situacao, 'situacao', (s) => !s.dispensa || c.permiteDispensa)}
      ${c.permiteDispensa ? `<p class="ajuda">Dispensa: ${esc(c.fonteDispensa)}. Cumpre o requisito, mas não soma créditos.</p>` : ''}
      <label class="campo"><span>Descrição <small>opcional</small></span><input type="text" name="descricao" id="f-desc" value="${esc(o.descricao)}" placeholder="Disciplina, turma, supervisor"></label>`;
  }
  if (kind === 'sem') {
    const c = R.seminario;
    return `<div class="linha"><label class="campo"><span>Horas certificadas <small>opcional</small></span><input type="number" name="horas" id="f-horas" min="0" step="1" value="${esc(o.horas)}"></label>
      <label class="campo"><span>Créditos <small>de ${c.min} a ${c.max}</small></span><input type="number" name="creditos" id="f-cr" min="${c.min}" max="${c.max}" step="1" value="${esc(o.creditos ?? c.min)}"></label></div>
      <p class="ajuda">Cada ${c.horasPorCredito} horas certificadas valem 1 crédito. Não pode ser aproveitado de outro programa.</p>
      ${radiosSit('atividade', o.situacao, 'situacao', (s) => !s.dispensa)}
      <label class="campo"><span>Descrição <small>opcional</small></span><input type="text" name="descricao" id="f-desc" value="${esc(o.descricao)}" placeholder="Edição do seminário"></label>`;
  }
  if (kind === 'prod') {
    const catSel = o.categoria || '';
    const P = R.producao;
    const opcoes = P.capitulos.map((cap) => {
      const cats = cap.categorias.filter((c) => c.calculo !== 'externo');
      if (!cats.length) return '';
      return `<optgroup label="${esc(cap.nome)}${cap.teto != null ? ` (até ${cap.teto} no capítulo)` : ''}">${cats.map((c) => `<option value="${c.id}" ${c.id === catSel ? 'selected' : ''}>${esc(c.nome)}${c.teto != null ? ` · até ${c.teto}` : ''}</option>`).join('')}</optgroup>`;
    }).join('');
    const antigo = o.migrado && o.tipoAntigo ? `<p class="caixa alerta">Esta produção veio do formato antigo (${esc(o.tipoAntigo)}${o.creditosAntigos != null ? `, ${esc(o.creditosAntigos)} créditos` : ''}). Confira a categoria, a classe e os bônus pela IN III e salve.</p>` : '';
    return `${antigo}<label class="campo"><span>Categoria <small>IN III, Anexo I</small></span><select name="categoria" id="f-cat"><option value="" ${catSel ? '' : 'selected'} disabled>Escolha a categoria</option>${opcoes}</select><small id="f-cat-ajuda" class="cat-ajuda">${ajudaCat(catSel)}</small></label>
      <label class="campo"><span>Título</span><input type="text" name="titulo" id="f-titulo" value="${esc(o.titulo)}" placeholder="Ex.: artigo sobre o tema da dissertação"></label>
      <div id="campos-cat">${camposCategoria(catSel, o)}</div>
      ${radiosSit('producao', o.situacao)}
      <label class="campo"><span>Descrição <small>opcional</small></span><textarea name="descricao" id="f-desc" rows="2" placeholder="Veículo, coautores, link">${esc(o.descricao)}</textarea></label>
      <p class="ajuda">${esc(P.observacao || '')} ${P.estagioContaNoTeto ? '' : 'O estágio em docência é lançado na aba Estágio e não entra no teto de produções.'}</p>`;
  }
  return '';
}
const marcado = (lista, id) => (lista || []).includes(id) ? 'checked' : '';
const crTxtCurto = (n) => cr(n);
const valorOpcao = (x) => x.porQualis ? `${Object.entries(x.porQualis).map(([q, v]) => `${q} ${fmt(v)}`).join(', ')}; demais ${fmt(x.outros)}` : x.fator != null ? `× ${fmt(x.fator)}` : crTxtCurto(x.creditos);
function caixas(nome, itens, sel, tipo = 'checkbox') {
  return `<div class="opcoes">${itens.map((x) => `<label><input type="${tipo}" name="${nome}" value="${esc(x.id)}" ${marcado(sel, x.id)}><span>${esc(x.nome)}<small>${esc(valorOpcao(x))}${x.fonte ? ` · ${esc(x.fonte)}` : ''}</small></span></label>`).join('')}</div>`;
}
function grupoCampos(legenda, ajuda, corpo) {
  return `<fieldset class="campo" style="border:0;padding:0;margin:0"><legend class="rot" style="padding:0;margin-bottom:6px">${legenda}${ajuda ? ` <small>${ajuda}</small>` : ''}</legend>${corpo}</fieldset>`;
}
// Campos de uma produção conforme o cálculo da categoria.
function camposCategoria(catId, o = {}) {
  const ref = E.categoriaProducao(R, catId);
  if (!ref) return '<p class="ajuda">Escolha a categoria para ver as classes, os bônus e os tetos.</p>';
  const { cat, cap } = ref;
  const h = [];
  if (cat.calculo === 'classe') {
    h.push(grupoCampos('Classe', '', caixas('cl', cat.classes, o.classes, 'radio')));
    if (cat.classes.some((c) => c.porQualis)) h.push(`<label class="campo"><span>Qualis do veículo <small>só na classe internacional</small></span><select name="qualis" id="f-qualis"><option value="">Ainda não sei</option>${R.qualis.niveis.map((q) => `<option ${q === o.qualis ? 'selected' : ''}>${q}</option>`).join('')}</select><small>A1 a A4 também atende a publicação exigida para a defesa.</small></label>`);
    if ((cat.fatores || []).length) h.push(grupoCampos('Fatores', 'multiplicam o valor, sem arredondar', caixas('fator', cat.fatores, o.fatores)));
  } else if (cat.calculo === 'baseBonus') {
    h.push(grupoCampos('Base', `obrigatória; conta a maior${cat.tetoBase != null ? `, até ${cat.tetoBase}` : ''}`, caixas('cl', [...cat.base, ...(cat.baseOuBonus || [])], o.classes)));
    h.push(grupoCampos('Bônus', `só com a base${cat.tetoBonus != null ? `; somam até ${cat.tetoBonus}` : ''}`, caixas('bonus', cat.bonus || [], o.bonus)));
  } else if (cat.calculo === 'cumulativo') {
    h.push(grupoCampos('Classes', 'somam entre si', caixas('cl', cat.classes, o.classes)));
    if (cat.classes.some((c) => c.requer === 'tracao')) h.push(`<label class="check"><input type="checkbox" name="tracao" ${o.tracao ? 'checked' : ''}><span>Tração comprovada: venda ou contratação paga a cliente externo, ou investimento externo recebido</span></label>`);
    if ((cat.bonus || []).length) h.push(grupoCampos('Bônus', 'só com ao menos uma classe', caixas('bonus', cat.bonus, o.bonus)));
  } else if (cat.calculo === 'horas') {
    h.push(`<label class="campo"><span>Horas certificadas</span><input type="number" name="horas" id="f-horas-ext" min="0" step="1" value="${esc(o.horas)}"><small>Somam com as de outras ações; cada bloco de ${cat.horasPorCredito} h vale 1 crédito.</small></label>`);
    h.push(grupoCampos('Bônus', 'cada um vale uma vez no curso e exige ao menos 1 crédito por horas', caixas('bonus', cat.bonus || [], o.bonus)));
  } else if (cat.calculo === 'edicao') {
    h.push(`<label class="campo"><span>Edição do WPIES</span><input type="text" name="edicao" id="f-edicao" value="${esc(o.edicao)}" placeholder="Ano da edição"><small>Cada critério conta uma vez por edição.</small></label>`);
    h.push(grupoCampos('O que você fez nesta edição', 'a participação é exigida para os demais', caixas('crit', cat.criterios, o.criterios)));
  } else if (cat.calculo === 'conselho') {
    h.push(`<label class="campo"><span>Créditos estimados</span><input type="number" name="creditosConselho" id="f-crc" min="0" step="0.5" value="${esc(o.creditosConselho)}"><small>O Conselho define a pontuação e o teto no pedido.</small></label>`);
  }
  if ((cat.mesmoAto || []).length) {
    const par = cat.mesmoAto[0];
    const nomes = par.map((id) => (cat.bonus || []).find((b) => b.id === id)?.nome || id);
    h.push(`<label class="check"><input type="checkbox" name="mesmoAto" value="${esc(par.join(','))}" ${par.every((id) => (o.mesmoAto || []).includes(id)) ? 'checked' : ''}><span>${esc(nomes.join(' e '))} vieram do mesmo ato (contam uma vez)</span></label>`);
  }
  const lim = [
    cat.teto != null ? `até ${cat.teto} em ${cat.nome.toLowerCase()}` : '',
    ...(cat.secoes || []).map((x) => `${x.nome.toLowerCase()} até ${x.teto}`),
    ...(cap.tetosCompartilhados || []).filter((t) => t.categorias.includes(cat.id)).map((t) => `até ${t.teto} somado com ${t.categorias.filter((id) => id !== cat.id).map((id) => E.categoriaProducao(R, id)?.cat.nome.toLowerCase() || id).join(', ')}`),
    cap.teto != null ? `até ${cap.teto} no capítulo ${cap.nome.toLowerCase()}` : '',
    cat.tetoPorItem != null ? `até ${cat.tetoPorItem} por item` : '',
    cat.acumulo === 'maior' ? 'conta só o item de maior pontuação' : '',
  ].filter(Boolean);
  if (lim.length) h.push(`<p class="ajuda">Limites: ${esc(lim.join('; '))}. ${esc(cat.fonte)}.</p>`);
  if (cat.observacao) h.push(`<p class="ajuda">${esc(cat.observacao)}</p>`);
  h.push('<p class="caixa" id="f-vale" aria-live="polite"></p>');
  // Autoria, vínculo e casos especiais
  const extra = [];
  extra.push(`<label class="check"><input type="checkbox" name="vinculado" ${o.vinculado === false ? '' : 'checked'}><span>Vinculada à dissertação, a projeto de P&amp;D&amp;I ou à linha do PPGES</span></label>`);
  if (cat.autoria === 'orientador' || cat.autoria === 'orientador-computacao') extra.push(`<label class="check"><input type="checkbox" name="comOrientador" ${o.autoria?.comOrientador === false ? '' : 'checked'}><span>${cat.autoria === 'orientador' ? 'Em coautoria com o orientador' : 'Feita com o orientador'}</span></label>`);
  if (cat.autoria === 'orientador-computacao') extra.push(`<label class="check"><input type="checkbox" name="computacao" ${o.autoria?.computacao === false ? '' : 'checked'}><span>Relacionada à Computação</span></label>`);
  if (cat.permiteAnteriorIngresso) extra.push(`<label class="check"><input type="checkbox" name="docentePPGES" ${o.autoria?.docentePPGES === false ? '' : 'checked'}><span>Se foi publicada no ano anterior ao ingresso: com docente do PPGES e alinhada ao projeto</span></label>`);
  if (cat.distribuiCoautores) extra.push(`<label class="campo"><span>Seu percentual entre os autores discentes do PPGES <small>vazio vale 100%</small></span><input type="number" name="percentual" id="f-perc" min="0" max="100" step="1" value="${esc(o.percentual)}"></label>`);
  const outras = S.plano.producoes.filter((x) => x.id !== o.id);
  if (outras.length) extra.push(`<label class="campo"><span>É revisão, nova versão ou parte de outra produção? <small>conta só a maior pontuação</small></span><select name="mesmoItemDe" id="f-mesmo"><option value="">Não</option>${outras.map((x) => `<option value="${esc(x.id)}" ${x.id === o.mesmoItemDe ? 'selected' : ''}>${esc(nomeItem('prod', x))}</option>`).join('')}</select></label>`);
  if (cat.id !== 'artigo') extra.push(`<label class="check"><input type="checkbox" name="relevante" ${o.relevante ? 'checked' : ''}><span>O orientador considera esta produção relevante para a defesa (precisa de aprovação do Conselho)</span></label>`);
  h.push(`<details class="mais"><summary>Autoria, vínculo e casos especiais</summary><div style="display:grid;gap:12px;margin-top:8px">${extra.join('')}</div></details>`);
  return `<div style="display:grid;gap:14px">${h.join('')}</div>`;
}
const marcados = (f, nome) => $$(`input[name="${nome}"]:checked`, f).map((x) => x.value);
// Lê os campos de produção do formulário.
function lerProducao(f, base) {
  const categoria = val(f, 'categoria');
  const ref = E.categoriaProducao(R, categoria);
  const { migrado, tipoAntigo, creditosAntigos, tipo, creditos, ...resto } = base;
  const o = { id: resto.id, semestre: resto.semestre, categoria, titulo: val(f, 'titulo').trim(), descricao: val(f, 'descricao').trim(), situacao: val(f, 'situacao') };
  if (!ref) return o;
  const cat = ref.cat;
  o.classes = marcados(f, 'cl');
  if (f.elements.qualis) o.qualis = val(f, 'qualis');
  if ((cat.fatores || []).length) o.fatores = marcados(f, 'fator');
  if ((cat.bonus || []).length) o.bonus = marcados(f, 'bonus');
  if (cat.calculo === 'horas') o.horas = val(f, 'horas');
  if (cat.calculo === 'edicao') { o.edicao = val(f, 'edicao').trim(); o.criterios = marcados(f, 'crit'); }
  if (cat.calculo === 'conselho') o.creditosConselho = val(f, 'creditosConselho');
  if (f.elements.tracao) o.tracao = f.elements.tracao.checked;
  const ato = f.elements.mesmoAto;
  if (ato) o.mesmoAto = ato.checked ? ato.value.split(',') : [];
  o.vinculado = f.elements.vinculado ? f.elements.vinculado.checked : true;
  const autoria = {};
  if (f.elements.comOrientador) autoria.comOrientador = f.elements.comOrientador.checked;
  if (f.elements.computacao) autoria.computacao = f.elements.computacao.checked;
  if (f.elements.docentePPGES) autoria.docentePPGES = autoria.alinhadoProjeto = f.elements.docentePPGES.checked;
  o.autoria = autoria;
  if (f.elements.percentual) o.percentual = val(f, 'percentual');
  if (f.elements.mesmoItemDe) o.mesmoItemDe = val(f, 'mesmoItemDe');
  o.relevante = !!f.elements.relevante?.checked;
  return o;
}
// Mostra quanto o item vale enquanto o aluno preenche.
function atualizarValor() {
  const el = $('#f-vale');
  const f = $('#fform');
  if (!el || !f) return;
  const id = dlg.dataset.item || '_novo';
  const o = lerProducao(f, { id, semestre: $('#add-sem')?.value || achar('prod', id)?.semestre || '' });
  const ref = E.categoriaProducao(R, o.categoria);
  if (!ref) { el.innerHTML = ''; return; }
  const v = E.creditosDaProducao(R, o);
  const { avisos } = E.valorProducao(ref.cat, o);
  // simula o plano com este item para mostrar quanto conta depois dos tetos.
  const p = clone(S.plano);
  p.producoes = p.producoes.filter((x) => x.id !== id).concat(o);
  const it = E.avaliar(R, p, 'plano').itens[id] || { contabilizado: 0, avisos: [] };
  const conta = it.contabilizado || 0;
  const cortes = (it.avisos || []).filter((a) => /^Contam /.test(a)).map((a) => a.replace(/^Contam [\d.,]+: /, ''));
  const curso = ref.cat.calculo === 'horas' || ref.cat.calculo === 'edicao';
  const motivo = conta < v ? (cortes.length ? `${conta ? 'Não conta tudo' : 'Não conta'}: o ${cortes[cortes.length - 1]} já está cheio.` : 'Parte não conta no seu plano.') : conta > v && curso ? 'Somado às outras do curso.' : v ? 'Conta inteiro no seu plano.' : 'Marque as opções acima para ver o valor.';
  el.innerHTML = `<span class="vale-conta"><span><small>Este item vale</small><b>${cr(v)}</b></span><span class="${conta < v ? 'corta' : ''}"><small>No seu plano conta</small><b>${cr(conta)}</b></span></span><span class="vale-motivo">${esc(motivo)}${avisos.length ? ` ${esc(avisos.join('. '))}.` : ''}</span>`;
}
function trocarCategoria() { const sel = $('#f-cat'); if (sel) { const aj = $('#f-cat-ajuda'); if (aj) aj.innerHTML = ajudaCat(sel.value); $('#campos-cat').innerHTML = camposCategoria(sel.value, { id: dlg.dataset.item }); atualizarValor(); } }
function sincronizarHoras() {
  const h = Number($('#f-horas')?.value), hpc = R.seminario.horasPorCredito;
  if (h > 0 && hpc) $('#f-cr').value = Math.max(R.seminario.min, Math.min(R.seminario.max, Math.floor(h / hpc)));
}
function lerForm(kind, f, base) {
  const o = { ...base };
  const sit = val(f, 'situacao');
  if (kind === 'outra' || (kind === 'disc' && !base.catalogoId)) {
    const nome = val(f, 'nome').trim();
    if (!nome) { $('#f-nome').focus(); $('#f-nome').setAttribute('aria-invalid', 'true'); return null; }
    return { ...o, catalogoId: null, codigo: o.codigo || '', nome, creditos: Number(val(f, 'creditos')) || 0, grupo: val(f, 'grupo'), situacao: sit };
  }
  if (kind === 'disc') return { ...o, situacao: sit };
  if (kind === 'est' || kind === 'sem') {
    const out = { ...o, creditos: Number(val(f, 'creditos')) || 0, situacao: sit, descricao: val(f, 'descricao').trim() };
    if (kind === 'sem') out.horas = val(f, 'horas');
    return out;
  }
  if (kind === 'prod') {
    if (!val(f, 'categoria')) { $('#f-cat').focus(); $('#f-cat').setAttribute('aria-invalid', 'true'); return null; }
    return lerProducao(f, o);
  }
  return o;
}

// ----- Editar -----
function abrirEditar(kind, id) {
  const o = achar(kind, id);
  if (!o) return;
  const info = S.res.itens[id] || {};
  const avisos = (info.avisos || []).filter((a) => a !== 'Sem semestre definido' && !(o.migrado && a.includes('formato antigo')));
  const titulo = kind === 'disc' ? esc(o.nome || 'Disciplina') : kind === 'prod' ? 'Produção' : NOME_CURTO[kind];
  abrir({
    titulo,
    corpo: `${avisos.length ? `<p class="caixa alerta">${esc(avisos.join('. '))}.</p>` : ''}
      <label class="campo"><span>Semestre</span><select name="semestre" id="f-sem">${opcoesSem(o.semestre, { vazio: 'Sem semestre' })}</select></label>
      ${formItem(kind, o)}`,
    pe: '<button type="button" class="btn perigo esq" data-remover>Remover</button><button type="button" class="btn sec" data-fechar>Cancelar</button><button type="submit" class="btn pri">Salvar</button>',
  });
  dlg.oninput = (e) => { if (e.target.name === 'horas') sincronizarHoras(); if (e.target.name === 'categoria') trocarCategoria(); else if (e.target.closest('#campos-cat')) atualizarValor(); };
  dlg.dataset.item = id;
  atualizarValor();
  dlg.onclick = (e) => {
    if (!e.target.closest('[data-remover]')) return;
    const nome = nomeItem(kind, o);
    mudar((p) => { p[KIND[kind].lista] = p[KIND[kind].lista].filter((x) => x.id !== id); }, { desfazer: true, msg: `Removido: ${nome}` });
    fechar();
  };
  dlg.onsubmit = (e) => {
    e.preventDefault();
    const novo = lerForm(kind, e.target, { ...o, semestre: val(e.target, 'semestre') });
    if (!novo) return;
    mudar((p) => { const l = p[KIND[kind].lista]; l[l.findIndex((x) => x.id === id)] = novo; }, { desfazer: true, msg: 'Alterações salvas' });
    fechar();
  };
}

// ----- Marcos -----
function abrirMarcos() {
  const reqs = R.requisitos || [];
  const pub = S.res.checks.find((c) => c.id === 'publicacao');
  abrir({
    titulo: 'Marcos do curso',
    sub: 'Proficiência, qualificação, defesa e entrega do volume. Diga quando pretende fazer cada um.',
    corpo: `<div class="marcos">${reqs.map((r) => {
      const v = S.plano.requisitos[r.id] || {};
      return `<div class="marco-l"><strong>${esc(r.nome)}</strong>
        <div class="linha"><label class="campo"><span>Semestre</span><select name="sem-${r.id}" id="m-${r.id}">${opcoesSem(v.semestre, { vazio: 'Ainda não sei' })}</select></label>
        <label class="check"><input type="checkbox" name="ok-${r.id}" id="mk-${r.id}" ${v.concluido ? 'checked' : ''}><span>Já concluí</span></label></div>
        <small class="ajuda">${esc(r.fonte)}</small></div>`;
    }).join('')}
      ${pub ? `<div class="marco-l"><strong>${esc(pub.nome)}</strong><p class="${pub.ok ? '' : 'ajuda'}">${pub.ok ? '✓ ' : ''}${esc(pub.detalhe)}</p>${pub.ok ? '' : '<div><button type="button" class="btn sec mini" data-prod>Planejar uma produção</button></div>'}<small class="ajuda">Calculado a partir das produções do plano. ${esc(pub.fonte)}</small></div>` : ''}
    </div>`,
    pe: '<button type="button" class="btn sec" data-fechar>Cancelar</button><button type="submit" class="btn pri">Salvar marcos</button>',
  });
  dlg.onclick = (e) => { if (e.target.closest('[data-prod]')) abrirAdicionar({ aba: 'prod' }); };
  dlg.onsubmit = (e) => {
    e.preventDefault();
    const f = e.target;
    mudar((p) => {
      for (const r of reqs) {
        const sem = val(f, `sem-${r.id}`), ok = f.elements[`ok-${r.id}`].checked;
        if (sem || ok) p.requisitos[r.id] = { ...(p.requisitos[r.id] || {}), semestre: sem, concluido: ok };
        else delete p.requisitos[r.id];
      }
    }, { desfazer: true, msg: 'Marcos atualizados' });
    fechar();
  };
}

// ----- Primeiro acesso -----
function abrirComecar() {
  const atual = idx(semestreAtual());
  const ops = [];
  for (let i = atual - 4; i <= atual + 1; i++) ops.push(E.semestreDeIndice(i));
  const sel = S.exemplo ? semestreAtual() : (S.plano.aluno.ingresso || semestreAtual());
  abrir({
    titulo: 'Vamos montar o seu plano',
    sub: 'Leva um minuto. Tudo fica só neste navegador, e você pode mudar depois.',
    corpo: `<div class="passos"><div><b>1</b>Escolha as disciplinas de cada semestre</div><div><b>2</b>Planeje estágio, seminário e produções</div><div><b>3</b>Veja o que falta e ajuste</div></div>
      <label class="campo"><span>Em que semestre você entrou?</span><select name="ingresso" id="c-ing">${ops.map((s) => `<option ${s === sel ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      <fieldset class="campo" style="border:0;padding:0;margin:0"><legend class="rot" style="padding:0;margin-bottom:6px">Em quantos semestres quer terminar?</legend>
        <div class="opcoes">${[[2, '12 meses, o prazo mínimo'], [3, '18 meses'], [4, '24 meses, o prazo máximo']].map(([n, t]) => `<label><input type="radio" name="n" value="${n}" ${n === 4 ? 'checked' : ''}><span>${n} semestres<small>${t}</small></span></label>`).join('')}</div></fieldset>
      <label class="campo"><span>Seu nome <small>opcional, aparece no PDF</small></span><input type="text" name="nome" id="c-nome" autocomplete="name"></label>`,
    pe: `${S.exemplo ? '<button type="button" class="btn sec esq" data-fechar>Continuar no exemplo</button>' : ''}<button type="submit" class="btn pri">Criar meu plano</button>`,
  });
  dlg.onsubmit = (e) => {
    e.preventDefault();
    const f = e.target;
    const antes = { plano: clone(S.plano), exemplo: S.exemplo };
    S.plano = planoVazio();
    S.plano.aluno.ingresso = val(f, 'ingresso');
    S.plano.aluno.nome = val(f, 'nome').trim();
    S.plano.preferencias.semestres = Number(val(f, 'n')) || 4;
    S.exemplo = false;
    S.undo = antes;
    salvar(); render(); fechar();
    avisar('Plano criado. Comece pelo 1º semestre.', true);
    $('#quadro').focus();
  };
}

// ----- Dados do aluno -----
function abrirAluno() {
  const a = S.plano.aluno;
  const campo = (k, rot, tipo = 'text', extra = '') => `<label class="campo"><span>${rot}</span><input type="${tipo}" name="${k}" id="a-${k}" value="${esc(a[k])}" ${extra}></label>`;
  abrir({
    titulo: 'Dados do aluno',
    sub: 'Usados no resumo e no PDF. Só o semestre de ingresso muda as contas.',
    corpo: `<div class="linha"><label class="campo"><span>Semestre de ingresso</span><select name="ingresso" id="a-ingresso">${(() => { const b = idx(semestreAtual()); const l = []; for (let i = b - 6; i <= b + 2; i++) l.push(E.semestreDeIndice(i)); if (a.ingresso && !l.includes(a.ingresso)) l.push(a.ingresso); return l.sort(E.compararSemestres).map((s) => `<option ${s === a.ingresso ? 'selected' : ''}>${s}</option>`).join(''); })()}</select></label>
      <label class="campo"><span>Semestres no quadro</span><select name="n" id="a-n">${[2, 3, 4, 5, 6].map((n) => `<option ${n === nSem() ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
      ${campo('nome', 'Nome', 'text', 'autocomplete="name"')}
      <div class="linha">${campo('matricula', 'Matrícula')}${campo('email', 'E-mail', 'email', 'autocomplete="email"')}</div>
      <div class="linha">${campo('orientador', 'Orientador(a)')}${campo('coorientador', 'Coorientador(a)')}</div>
      <label class="campo"><span>Observações</span><textarea name="observacoes" id="a-obs" rows="2">${esc(a.observacoes)}</textarea></label>`,
    pe: '<button type="button" class="btn sec" data-fechar>Cancelar</button><button type="submit" class="btn pri">Salvar</button>',
  });
  dlg.onsubmit = (e) => {
    e.preventDefault();
    const f = e.target;
    mudar((p) => {
      for (const k of ['ingresso', 'nome', 'matricula', 'email', 'orientador', 'coorientador', 'observacoes']) p.aluno[k] = val(f, k).trim();
      p.preferencias.semestres = Number(val(f, 'n')) || 4;
    }, { desfazer: true, msg: 'Dados salvos' });
    fechar();
  };
}

// ----- Arquivo -----
function arquivoJSON() {
  return JSON.stringify({ formato: 'planejador-ppges-plano', versao: 2, salvoEm: new Date().toISOString(), regras: { versao: R.versao, personalizadas: false }, plano: S.plano }, null, 2);
}
function baixar(nome, conteudo, tipo) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = document.createElement('a');
  a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const nomeArquivo = () => `plano-estudos-${(S.plano.aluno.nome || 'ppges').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ppges'}`;
async function copiar(texto, msg) {
  try { await navigator.clipboard.writeText(texto); avisar(msg); }
  catch { abrir({ titulo: 'Copie o texto abaixo', corpo: `<textarea readonly rows="12" id="copia">${esc(texto)}</textarea><p class="ajuda">Selecione tudo e copie.</p>`, pe: '<button type="button" class="btn pri" data-fechar>Pronto</button>' }); $('#copia').select(); }
}
function carregarTexto(txt) {
  let dados;
  try { dados = JSON.parse(txt); } catch { return 'Esse texto não é um arquivo de plano válido.'; }
  const plano = dados?.formato === 'planejador-ppges-plano' ? dados.plano : dados?.aluno ? dados : null;
  if (!plano) return 'Esse arquivo não parece um plano do planejador.';
  S.undo = { plano: clone(S.plano), exemplo: S.exemplo };
  S.plano = normalizar(plano); S.exemplo = false;
  salvar(); render(); fechar();
  avisar('Plano carregado.', true);
  return '';
}
function abrirArquivo() {
  abrir({
    titulo: 'Salvar ou abrir',
    sub: 'Seu plano fica só neste navegador. Para trocar de computador ou mandar ao orientador, guarde um arquivo.',
    corpo: `<div class="menu-lista">
      ${emFrame ? '<button type="button" data-a="copiar-json">Copiar o plano<small>Cole num e-mail ou num arquivo .json para guardar</small></button>'
        : '<button type="button" data-a="baixar">Baixar arquivo do plano<small>Um .json que abre de novo aqui, em qualquer computador</small></button><button type="button" data-a="csv">Baixar planilha<small>Um .csv que abre no Excel</small></button>'}
      <button type="button" data-a="resumo">Copiar resumo em texto<small>Para colar numa mensagem ao orientador</small></button>
      ${emFrame ? '' : '<button type="button" data-a="pdf">Imprimir ou salvar PDF<small>Resumo, itens por semestre e requisitos</small></button>'}
    </div>
    <label class="campo"><span>Abrir um arquivo de plano</span><input type="file" id="f-arq" accept=".json,application/json"><small>Funciona com arquivos da versão anterior também.</small></label>
    <details><summary class="btn link" style="padding:0">Colar um plano em texto</summary><div style="display:grid;gap:8px;margin-top:8px"><textarea id="f-colar" rows="5" aria-label="Plano em texto"></textarea><button type="button" class="btn sec" data-a="colar">Carregar o texto colado</button></div></details>
    <p id="f-erro" class="caixa alerta" hidden role="alert"></p>`,
    pe: '<button type="button" class="btn sec" data-fechar>Fechar</button>',
  });
  const erro = (m) => { const el = $('#f-erro'); el.textContent = m; el.hidden = !m; };
  dlg.onclick = (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'baixar') { baixar(`${nomeArquivo()}.json`, arquivoJSON(), 'application/json'); avisar('Arquivo baixado.'); }
    if (a === 'csv') { baixar(`${nomeArquivo()}.csv`, '﻿' + csv(), 'text/csv;charset=utf-8'); avisar('Planilha baixada.'); }
    if (a === 'copiar-json') copiar(arquivoJSON(), 'Plano copiado.');
    if (a === 'resumo') copiar(resumoTexto(), 'Resumo copiado.');
    if (a === 'pdf') { fechar(); imprimir(); }
    if (a === 'colar') erro(carregarTexto($('#f-colar').value));
  };
  dlg.onchange = async (e) => {
    if (e.target.id !== 'f-arq' || !e.target.files[0]) return;
    erro(carregarTexto(await e.target.files[0].text()));
  };
}

// ----- Claro ou escuro -----
function aplicarTema(t, gravar) {
  t = t === 'escuro' ? 'escuro' : 'claro';
  document.documentElement.setAttribute('data-theme', t === 'escuro' ? 'dark' : 'light');
  const b = $('[data-act=tema]');
  if (b) { b.setAttribute('aria-pressed', String(t === 'escuro')); }
  if (gravar) store.gravar(CHAVE_TEMA, t);
}

// ----- Cores -----
function aplicarPaleta(id, gravar) {
  if (!PALETAS.some((p) => p.id === id)) id = PALETA_PADRAO;
  if (id === 'suave') document.documentElement.removeAttribute('data-paleta');
  else document.documentElement.setAttribute('data-paleta', id);
  for (const b of $$('[data-paleta]', document)) if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', String(b.dataset.paleta === id));
  if (gravar) store.gravar(CHAVE_PALETA, id);
}
function abrirCores() {
  const atual = store.ler(CHAVE_PALETA) || PALETA_PADRAO;
  abrir({
    titulo: 'Cores da página',
    sub: 'A escolha fica guardada neste navegador.',
    corpo: `<div class="paletas" role="group" aria-label="Paletas">${PALETAS.filter((p) => !p.oculta).map((p) => `<button type="button" data-paleta="${p.id}" aria-pressed="${p.id === atual}"><span class="amostra" aria-hidden="true">${p.cores.map((c) => `<i style="background:${c}"></i>`).join('')}</span>${esc(p.nome)}<small>${esc(p.desc)}</small></button>`).join('')}</div>`,
  });
  dlg.onclick = (e) => {
    const b = e.target.closest('button[data-paleta]');
    if (b) aplicarPaleta(b.dataset.paleta, true);
  };
}

// ----- Menu -----
function abrirMenu() {
  abrir({
    titulo: 'Mais opções',
    corpo: `<div class="menu-lista">
      <button type="button" data-a="aluno">Dados do aluno<small>Nome, orientador, ingresso e semestres no quadro</small></button>
      <button type="button" data-a="marcos">Marcos do curso<small>Proficiência, qualificação, defesa e volume</small></button>
      <button type="button" data-a="arquivo">Salvar, abrir, resumo e PDF</button>
      <button type="button" data-a="cores">Cores da página<small>Névoa, Suave ou Original</small></button>
      ${S.exemplo ? '' : '<button type="button" data-a="exemplo">Ver um plano de exemplo<small>Seu plano continua guardado</small></button>'}
      ${S.exemplo ? '' : '<button type="button" class="perigo" data-a="zerar">Começar de novo<small>Apaga o plano deste navegador</small></button>'}
    </div>`,
  });
  dlg.onclick = (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'aluno') abrirAluno();
    if (a === 'marcos') abrirMarcos();
    if (a === 'arquivo') abrirArquivo();
    if (a === 'cores') abrirCores();
    if (a === 'exemplo') { S.undo = { plano: clone(S.plano), exemplo: false }; S.plano = planoExemplo(); S.exemplo = true; salvar(); render(); fechar(); avisar('Mostrando um exemplo. Seu plano continua guardado.', true); }
    if (a === 'zerar') abrirZerar();
  };
}
function abrirZerar() {
  abrir({
    titulo: 'Apagar o plano e começar de novo?',
    corpo: '<p>Tudo o que está no quadro sai deste navegador. Se quiser guardar, baixe o arquivo do plano antes. Logo depois de apagar, ainda dá para desfazer.</p>',
    pe: '<button type="button" class="btn sec" data-fechar>Cancelar</button><button type="button" class="btn perigo" data-a="sim">Apagar e começar</button>',
  });
  dlg.onclick = (e) => {
    if (e.target.closest('[data-a="sim"]')) abrirComecar();
  };
}

// ---------- Resumo em texto, CSV e impressão ----------
function linhasPorSemestre() {
  return colunas().map((s) => ({
    s, titulo: s ? `${rotuloSem(s)} (${s})` : 'Sem semestre',
    itens: itensDoQuadro().filter((i) => (s ? i.semestre === s : !i.semestre)).map((i) => {
      if (i.kind === 'req') return { nome: i.req.nome, det: i.o.concluido ? 'Concluído' : 'Previsto', cr: '' };
      const sit = E.situacao(R, KIND[i.kind].cat, i.o.situacao);
      const cod = i.kind === 'est' ? R.estagio.codigo : i.kind === 'sem' ? R.seminario.codigo : '';
      const g = i.kind === 'disc' ? `Grupo ${i.o.grupo}` : NOME_CURTO[i.kind] ? `${NOME_CURTO[i.kind]}${cod ? ` (${cod})` : ''}` : E.categoriaProducao(R, i.o.categoria)?.cat.nome || 'Produção';
      return { nome: nomeItem(i.kind, i.o), det: `${g} · ${sit.nome}`, cr: sit.dispensa ? 'dispensa' : fmt(creditosItem(i.kind, i.o)), n: sit.conta && !sit.dispensa ? creditosItem(i.kind, i.o) : 0, conta: sit.conta };
    }),
  }));
}
function resumoTexto() {
  const a = S.plano.aluno, r = S.res;
  const pend = r.checks.filter((c) => !c.limite && !c.ok).map((c) => `- ${acaoPendencia(c).t}`);
  const l = [`Plano de estudos · ${R.programa.sigla}`];
  if (a.nome) l.push(`Aluno(a): ${a.nome}`);
  if (a.orientador) l.push(`Orientador(a): ${a.orientador}`);
  if (a.ingresso) l.push(`Ingresso: ${a.ingresso}`);
  l.push('', `${S.modo === 'plano' ? 'Todo o plano' : 'Só o concluído'}: ${fmt(r.totais.total)} de ${R.creditosTotais} créditos.`);
  l.push(pend.length ? `O que falta:\n${pend.join('\n')}` : 'Nada pendente.');
  for (const s of linhasPorSemestre()) {
    l.push('', s.titulo);
    l.push(...(s.itens.length ? s.itens.map((i) => `- ${i.nome} (${[i.cr && (i.cr === 'dispensa' ? i.cr : `${i.cr} ${i.cr === '1' ? 'crédito' : 'créditos'}`), i.det].filter(Boolean).join(', ')})`) : ['- nada planejado']));
  }
  l.push('', 'Gerado pelo planejador não oficial. Confira com a secretaria e as normas do programa.');
  return l.join('\n');
}
function csv() {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const l = [['Semestre', 'Item', 'Detalhe', 'Créditos'].map(q).join(';')];
  for (const s of linhasPorSemestre()) for (const i of s.itens) l.push([s.s, i.nome, i.det, i.cr].map(q).join(';'));
  return l.join('\r\n');
}
function imprimir() {
  const a = S.plano.aluno, r = S.res;
  const pend = r.checks.filter((c) => !c.limite && !c.ok);
  const ok = !!r.concluido;
  const campo = (rot, v) => (v ? `<div><dt>${rot}</dt><dd>${esc(v)}</dd></div>` : '');
  const sem = (s) => {
    const soma = s.itens.reduce((t, i) => t + (i.n || 0), 0);
    return `<section class="imp-sem"><h2>${esc(s.titulo)}${soma ? `<span>${cr(soma)}</span>` : ''}</h2><table><colgroup><col style="width:46%"><col><col style="width:13%"></colgroup><thead><tr><th>Item</th><th>Detalhe</th><th class="imp-n">Créditos</th></tr></thead><tbody>${s.itens.map((i) => `<tr class="${i.cr === '' ? 'imp-marco' : i.conta === false ? 'imp-fora' : ''}"><td>${esc(i.nome)}</td><td>${esc(i.det)}</td><td class="imp-n">${esc(i.cr)}</td></tr>`).join('') || '<tr><td colspan="3" class="imp-vazio">Nada planejado.</td></tr>'}</tbody></table></section>`;
  };
  $('#impressao').innerHTML = `<header class="imp-cab">
      <div><p class="imp-inst">Documento não oficial · simulação de planejamento</p>
        <h1>Plano de estudos</h1><p class="imp-prog">${esc(R.programa.nome)} · ${esc(R.programa.sigla)}</p></div>
      <div class="imp-selo${ok ? ' imp-ok' : ''}"><strong>${fmt(r.totais.total)}<small>/${R.creditosTotais}</small></strong><span>créditos · ${S.modo === 'plano' ? 'todo o plano' : 'só o concluído'}</span></div>
    </header>
    <dl class="imp-aluno">${campo('Aluno(a)', a.nome)}${campo('Orientador(a)', a.orientador)}${campo('Ingresso', a.ingresso)}</dl>
    <p class="imp-total${pend.length ? '' : ' imp-ok'}"><strong>${fmt(r.totais.total)} de ${R.creditosTotais} créditos</strong> (${S.modo === 'plano' ? 'todo o plano' : 'só o concluído'}). ${pend.length ? `Pendências: ${pend.map((c) => esc(acaoPendencia(c).t)).join('; ')}.` : 'Nada pendente.'}</p>
    ${linhasPorSemestre().map(sem).join('')}
    <section class="imp-req"><h2>Requisitos</h2><table><colgroup><col style="width:36%"><col><col style="width:26%"></colgroup><tbody>${r.checks.filter((c) => !c.limite).map((c) => `<tr><td><span class="imp-marca${c.ok ? ' imp-ok' : ''}">${c.ok ? '✓' : '✗'}</span> ${esc(c.nome)}</td><td>${c.unidade ? `${fmt(c.atual)} de ${c.alvo}` : esc(c.detalhe || '')}</td><td class="imp-fonte">${esc(c.fonte || '')}</td></tr>`).join('')}</tbody></table></section>
    <p class="imp-leg">${esc($('.rodape p').textContent)} Gerado em ${new Date().toLocaleDateString('pt-BR')}.</p>`;
  try { window.print(); } catch { avisar('Este navegador não deixou imprimir.'); }
}

// ---------- Eventos da página ----------
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b || dlg.contains(b)) return;
  const a = b.dataset.act;
  if (a === 'add') abrirAdicionar({ sem: b.dataset.sem, aba: b.dataset.aba || 'disc', grupo: b.dataset.grupo || '' });
  else if (a === 'editar') abrirEditar(b.dataset.kind, b.dataset.id);
  else if (a === 'marcos') abrirMarcos();
  else if (a === 'menu') abrirMenu();
  else if (a === 'tema') { const esc = document.documentElement.getAttribute('data-theme') !== 'dark'; aplicarTema(esc ? 'escuro' : 'claro', true); avisar(esc ? 'Modo escuro ligado' : 'Modo claro ligado'); }
  else if (a === 'arquivo') abrirArquivo();
  else if (a === 'comecar') abrirComecar();
  else if (a === 'ver-falta') { $('#resumo').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); $('#titulo-falta').setAttribute('tabindex', '-1'); $('#titulo-falta').focus({ preventScroll: true }); }
  else if (a === 'ver-tudo') { S.verTudo = true; renderResumo(); $$('.pend')[4]?.querySelector('button')?.focus(); }
  else if (a === 'mais-semestre') mudar((p) => { p.preferencias.semestres = nSem() + 1; }, { msg: 'Mais um semestre no quadro' });
});
for (const r of $$('input[name=modo]')) r.addEventListener('change', () => {
  S.modo = r.value; store.gravar(CHAVE_MODO, S.modo); render();
});

// Arrastar e soltar entre semestres (computador). No celular, use o campo Semestre ao editar.
const quadro = $('#quadro');
quadro.addEventListener('dragstart', (e) => {
  const c = e.target.closest('.cartao');
  if (!c) return;
  e.dataTransfer.setData('text/plain', `${c.dataset.kind}|${c.dataset.id}`);
  e.dataTransfer.effectAllowed = 'move';
  c.classList.add('arrastando');
});
quadro.addEventListener('dragend', (e) => { e.target.closest?.('.cartao')?.classList.remove('arrastando'); $$('.col.alvo').forEach((x) => x.classList.remove('alvo')); });
quadro.addEventListener('dragover', (e) => {
  const col = e.target.closest('.col');
  if (!col || !col.dataset.sem) return;
  e.preventDefault();
  $$('.col.alvo').forEach((x) => x !== col && x.classList.remove('alvo'));
  col.classList.add('alvo');
});
quadro.addEventListener('drop', (e) => {
  const col = e.target.closest('.col');
  if (!col || !col.dataset.sem) return;
  e.preventDefault();
  col.classList.remove('alvo');
  const [kind, id] = e.dataTransfer.getData('text/plain').split('|');
  const o = achar(kind, id);
  if (!o || o.semestre === col.dataset.sem) return;
  mudar(() => { o.semestre = col.dataset.sem; }, { desfazer: true, msg: `Movido para o ${rotuloSem(col.dataset.sem).toLowerCase()}` });
});

// Barra fixa no celular quando o resumo sai da tela.
const barraMovel = $('#barra-movel');
const obsResumo = new IntersectionObserver(([ent]) => { barraMovel.hidden = ent.isIntersecting || innerWidth > 760; }, { threshold: 0 });
obsResumo.observe($('.placar'));

// ---------- Início ----------
const salvo = store.ler(CHAVE);
if (temConteudo(salvo)) { S.plano = normalizar(salvo); S.exemplo = false; }
else { S.plano = planoExemplo(); S.exemplo = true; }
aplicarTema(store.ler(CHAVE_TEMA) || 'claro', false);
aplicarPaleta(store.ler(CHAVE_PALETA) || PALETA_PADRAO, false);
const modoSalvo = store.ler(CHAVE_MODO);
if (modoSalvo === 'atual' || modoSalvo === 'plano') { S.modo = modoSalvo; $(`input[name=modo][value=${modoSalvo}]`).checked = true; }
$('#programa').textContent = `${R.programa.sigla} · ${R.programa.nome}`;
renderRegras();
salvar();
render();
}
