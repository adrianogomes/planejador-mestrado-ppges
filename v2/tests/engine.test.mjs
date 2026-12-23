import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { avaliar, validarRegras, posicaoNoCurso, creditosDaProducao, calcularProducoes, migrarPlano, migrarProducao } = require('../js/engine.js');

const fonte = readFileSync(new URL('../data/regras.js', import.meta.url), 'utf8');
const regras = JSON.parse(fonte.slice(fonte.indexOf('{'), fonte.lastIndexOf('}') + 1));
const chk = (res, id) => res.checks.find((c) => c.id === id);
const disc = (id, grupo, creditos, situacao = 'planejada', semestre = '2027/1') => ({ id, grupo, creditos, situacao, semestre, nome: id });

const planoCompleto = () => ({
  aluno: { ingresso: '2027/1' },
  disciplinas: [disc('a', 'I', 4, 'aprovada'), disc('b', 'II', 4, 'aprovada'), disc('c', 'III', 4), disc('d', 'IV', 4), disc('e', 'II', 4, 'planejada', '2027/2'), disc('f', 'I', 2, 'planejada', '2027/2')],
  estagio: [{ id: 'est', semestre: '2027/2', creditos: 2, situacao: 'planejada' }],
  seminarios: [{ id: 's1', semestre: '2027/2', creditos: 1, situacao: 'concluida' }, { id: 's2', semestre: '2028/1', creditos: 1, situacao: 'planejada' }],
  producoes: [],
  requisitos: { proficiencia: { concluido: true }, qualificacao: { semestre: '2028/1' }, defesa: { semestre: '2028/2' }, volume: { semestre: '2028/2' } },
});

test('regras padrão são válidas', () => {
  assert.deepEqual(validarRegras(regras), []);
});

test('plano completo atinge 24 créditos e mínimos por grupo', () => {
  const p = planoCompleto();
  p.producoes = [{ id: 'p1', categoria: 'artigo', classes: ['regional'], situacao: 'planejada', semestre: '2028/1', titulo: 'X' }, { id: 'p2', categoria: 'artigo', classes: ['internacional'], qualis: 'A3', fatores: ['curto'], situacao: 'planejada', semestre: '2028/1', titulo: 'Y' }];
  const r = avaliar(regras, p, 'plano');
  assert.equal(r.totais.disciplinas, 22);
  assert.equal(r.totais.producao, 2 + 4);
  assert.equal(r.totais.total, 22 + 2 + 2 + 6);
  assert.ok(chk(r, 'total').ok);
  assert.ok(chk(r, 'grupo-I').ok && chk(r, 'grupo-II').ok);
  assert.ok(chk(r, 'publicacao').ok);
  assert.equal(r.concluido, true);
});

test('situação atual conta só o que foi concluído', () => {
  const r = avaliar(regras, planoCompleto(), 'atual');
  assert.equal(r.totais.disciplinas, 8);
  assert.equal(r.totais.seminario, 1);
  assert.equal(r.totais.estagio, 0);
  assert.equal(chk(r, 'estagio').ok, false);
  assert.equal(chk(r, 'req-proficiencia').ok, true);
  assert.equal(chk(r, 'req-qualificacao').ok, false);
});

test('mínimo do Grupo I não é atendido por disciplinas do Grupo IV', () => {
  const p = { aluno: { ingresso: '2027/1' }, disciplinas: [disc('a', 'IV', 4), disc('b', 'II', 4), disc('c', 'IV', 4)] };
  const r = avaliar(regras, p);
  assert.equal(chk(r, 'disciplinas').ok, true);
  assert.equal(chk(r, 'grupo-I').ok, false);
});

test('estágio e seminário contam no máximo 4 créditos', () => {
  const p = { aluno: { ingresso: '2027/1' }, estagio: [{ id: 'e1', creditos: 3, semestre: '2027/1' }, { id: 'e2', creditos: 3, semestre: '2027/2' }] };
  const r = avaliar(regras, p);
  assert.equal(r.totais.estagio, 4);
  assert.equal(r.itens.e2.contabilizado, 1);
  assert.ok(r.avisos.some((a) => a.texto.includes('Estágio')));
});

test('dispensa de estágio atende o requisito sem créditos; seminário não admite dispensa', () => {
  const p = { aluno: { ingresso: '2027/1' }, estagio: [{ id: 'e', situacao: 'dispensada', semestre: '2027/1' }], seminarios: [{ id: 's', situacao: 'dispensada', semestre: '2027/1' }] };
  const r = avaliar(regras, p);
  assert.equal(chk(r, 'estagio').ok, true);
  assert.equal(r.totais.estagio, 0);
  assert.equal(chk(r, 'seminario').ok, false);
});

test('aproveitamento limitado a 24 créditos', () => {
  const p = { aluno: { ingresso: '2027/1' }, disciplinas: Array.from({ length: 7 }, (_, i) => disc(`x${i}`, 'IV', 4, 'aproveitada', '2026/1')) };
  const r = avaliar(regras, p);
  assert.equal(r.totais.disciplinas, 24);
  assert.equal(chk(r, 'aproveitamento').ok, false);
});

test('aviso para itens depois do 4º semestre', () => {
  assert.equal(posicaoNoCurso('2027/1', '2028/2'), 4);
  const r = avaliar(regras, { aluno: { ingresso: '2027/1' }, disciplinas: [disc('a', 'I', 4, 'planejada', '2029/1')] });
  assert.ok(r.avisos.some((a) => a.tipo === 'prazo'));
  assert.ok(r.itens.a.avisos.length > 0);
});

test('validarRegras aponta erros', () => {
  const r2 = structuredClone(regras);
  r2.catalogo.push({ id: 'AL5129', nome: 'dup', grupo: 'X', creditos: 4 });
  r2.producao.capitulos[0].categorias[0].classes[0].creditos = undefined;
  r2.producao.capitulos[0].categorias[1].calculo = 'livre';
  r2.producao.capitulos[5].tetosCompartilhados[0].categorias.push('artigo');
  const e = validarRegras(r2);
  assert.ok(e.some((x) => x.includes('repetido')));
  assert.ok(e.some((x) => x.includes('grupo inexistente')));
  assert.ok(e.some((x) => x.includes('"creditos"')));
  assert.ok(e.some((x) => x.includes('"calculo"')));
  assert.ok(e.some((x) => x.includes('fora do capítulo')));
});

// ---------- IN III (12/2026), Anexo I ----------
const { casos } = JSON.parse(readFileSync(new URL('./casos-in3.json', import.meta.url), 'utf8'));
for (const k of casos) {
  test(`IN III ${k.id}: ${k.descricao}`, () => {
    const r = calcularProducoes(regras.producao, k.producoes, k.opts);
    assert.equal(r.total, k.esperado.total);
    for (const [id, v] of Object.entries(k.esperado.itens)) assert.equal(r.porItem[id]?.contabilizado ?? 0, v, `item ${id}: ${(r.porItem[id]?.avisos || []).join('; ')}`);
  });
}

const prod = (id, categoria, extra = {}) => ({ id, categoria, titulo: `Produção fictícia ${id}`, semestre: '2027/2', situacao: 'planejada', ...extra });

test('estágio em docência fica fora do teto de 12 das produções', () => {
  assert.equal(regras.producao.estagioContaNoTeto, false);
  const p = { aluno: { ingresso: '2027/1' }, estagio: [{ id: 'e', creditos: 4, semestre: '2027/2' }], producoes: [prod('a', 'artigo', { classes: ['internacional'], qualis: 'A1' })] };
  const r = avaliar(regras, p);
  assert.equal(r.totais.estagio, 4);
  assert.equal(r.totais.producao, 12);
  assert.equal(chk(r, 'producao').alvo, 12);
});

test('avaliar soma produções no total e mostra os tetos de cada nível', () => {
  const p = { aluno: { ingresso: '2027/1' }, producoes: [
    prod('r1', 'representacao', { classes: ['representacao-discente'] }),
    prod('r2', 'representacao', { classes: ['equidade'] }),
    prod('m', 'mentoria', { classes: ['mentoria'] }),
    prod('i', 'infraestrutura', { classes: ['recurso-compartilhado'] }),
    prod('x', 'projeto', { classes: ['pdi'] }),
  ] };
  const r = avaliar(regras, p);
  assert.equal(r.totais.producao, 4); // teto do Cap. VI
  assert.equal(r.itens.r2.contabilizado, 0);
  assert.ok(r.itens.r2.avisos.some((a) => a.includes('teto de 1')));
  const cap = chk(r, 'producao-cap-ppges');
  assert.equal(cap.alvo, 4);
  assert.equal(cap.atual, 4);
  assert.equal(cap.informado, 7);
  assert.equal(chk(r, 'producao-cat-representacao').atual, 1);
  assert.ok(r.producao.find((c) => c.id === 'ppges').categorias.some((c) => c.id === 'mentoria'));
  assert.equal(r.totais.total, 4);
});

test('situação atual conta só produções com créditos validados', () => {
  const p = { aluno: { ingresso: '2027/1' }, producoes: [
    prod('a', 'artigo', { classes: ['regional'], situacao: 'validada' }),
    prod('b', 'artigo', { classes: ['regional'], situacao: 'aceita' }),
  ] };
  assert.equal(avaliar(regras, p, 'plano').totais.producao, 4);
  assert.equal(avaliar(regras, p, 'atual').totais.producao, 2);
});

test('publicação para a defesa: artigo Qualis A1 a A4 ou outra produção marcada como relevante', () => {
  const base = { aluno: { ingresso: '2027/1' } };
  assert.ok(chk(avaliar(regras, { ...base, producoes: [prod('a', 'artigo', { classes: ['internacional'], qualis: 'A4' })] }), 'publicacao').ok);
  assert.equal(chk(avaliar(regras, { ...base, producoes: [prod('a', 'artigo', { classes: ['internacional'], qualis: 'A5' })] }), 'publicacao').ok, false);
  assert.ok(chk(avaliar(regras, { ...base, producoes: [prod('s', 'software', { classes: ['registro'], relevante: true })] }), 'publicacao').ok);
});

test('creditosDaProducao dá o valor do item sozinho', () => {
  assert.equal(creditosDaProducao(regras, { categoria: 'artigo', classes: ['internacional'], qualis: 'A2', fatores: ['curto', 'premiado'] }), 7.5);
  assert.equal(creditosDaProducao(regras, { categoria: 'software', classes: ['registro'], bonus: ['adocao', 'alcance', 'impacto'] }), 6);
  assert.equal(creditosDaProducao(regras, { categoria: 'extensao', horas: 40, bonus: ['impacto'] }), 4);
  assert.equal(creditosDaProducao(regras, { categoria: 'wpies', edicao: '2027', criterios: ['participacao', 'poster'] }), 3);
  assert.equal(creditosDaProducao(regras, { categoria: 'inexistente' }), 0);
});

test('migração: produções salvas no formato antigo viram categorias da IN III', () => {
  const antigo = { aluno: { ingresso: '2027/1' }, producoes: [
    { id: 'a', tipo: 'artigo-periodico', qualis: 'B1', creditos: 4, semestre: '2027/2', situacao: 'planejada', titulo: 'Fictício' },
    { id: 'b', tipo: 'artigo-evento', qualis: 'A2', creditos: 2, semestre: '2027/2' },
    { id: 'c', tipo: 'artigo-evento', qualis: 'B3', creditos: 2, semestre: '2027/2' },
    { id: 'd', tipo: 'software', creditos: 2, semestre: '2027/2' },
    { id: 'e', tipo: 'relatorio-tecnico', semestre: '2027/2' },
    { id: 'f', tipo: 'material-didatico', semestre: '2027/2' },
    { id: 'g', tipo: 'organizacao-evento', semestre: '2027/2' },
    { id: 'h', tipo: 'representacao-discente', semestre: '2027/2' },
    { id: 'i', tipo: 'produto-processo', semestre: '2027/2' },
    { id: 'j', tipo: 'patente', semestre: '2027/2' },
    { id: 'k', tipo: 'tipo-que-nao-existe', semestre: '2027/2' },
  ] };
  const m = migrarPlano(regras, antigo);
  const by = Object.fromEntries(m.producoes.map((p) => [p.id, p]));
  assert.deepEqual([by.a.categoria, by.a.classes[0], by.a.qualis], ['artigo', 'internacional', 'B1']);
  assert.equal(by.b.classes[0], 'internacional');
  assert.equal(by.c.classes[0], 'nacional-principal');
  assert.deepEqual([by.d.categoria, by.d.classes.length], ['software', 0]);
  assert.deepEqual([by.e.categoria, by.e.classes[0]], ['documento-tecnico', 'relatorio']);
  assert.equal(by.f.classes[0], 'manual');
  assert.equal(by.g.categoria, 'organizacao-evento');
  assert.equal(by.h.categoria, 'representacao');
  assert.equal(by.i.categoria, 'produto-tecnologico');
  assert.equal(by.j.categoria, 'patente');
  assert.equal(by.k.categoria, undefined);
  for (const p of m.producoes) { assert.equal(p.migrado, true); assert.equal(p.tipo, undefined); }
  assert.equal(by.a.creditosAntigos, 4);
  assert.equal(by.a.titulo, 'Fictício');
  assert.deepEqual(migrarPlano(regras, m), m); // roda de novo sem mudar nada
  assert.equal(migrarProducao(regras, by.a), by.a);
  const r = avaliar(regras, m);
  assert.equal(r.itens.d.contabilizado, 0); // software sem base marcada
  assert.ok(r.itens.d.avisos.some((a) => a.includes('formato antigo')));
  assert.ok(r.itens.k.avisos.some((a) => a.includes('categoria')));
});

test('códigos: Adversarial AL5175, Estágio AL5148, Seminário AL5178; plano com o id antigo continua abrindo', () => {
  const d = regras.catalogo.find((x) => x.id === 'AL5175');
  assert.equal(d.codigo, 'AL5175');
  assert.equal(d.nome, 'Engenharia de Software Adversarial');
  assert.equal(d.observacao, undefined);
  assert.equal(regras.catalogo.some((x) => x.id === 'ES-ADVERSARIAL'), false);
  assert.equal(regras.estagio.codigo, 'AL5148');
  assert.equal(regras.seminario.codigo, 'AL5178');
  const antigo = { aluno: { ingresso: '2027/1' }, disciplinas: [{ id: 'x1', catalogoId: 'ES-ADVERSARIAL', codigo: '', nome: 'Engenharia de Software Adversarial', creditos: 4, grupo: 'II', semestre: '2027/1', situacao: 'planejada' }] };
  const m = migrarPlano(regras, antigo);
  assert.deepEqual([m.disciplinas[0].catalogoId, m.disciplinas[0].codigo, m.disciplinas[0].semestre], ['AL5175', 'AL5175', '2027/1']);
  assert.deepEqual(migrarPlano(regras, m), m);
  assert.equal(avaliar(regras, m).totais.porGrupo.II, 4);
});
