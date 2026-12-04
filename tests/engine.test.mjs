import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { avaliar, validarRegras, posicaoNoCurso, creditosDaProducao } = require('../js/engine.js');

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
  p.producoes = [{ id: 'p1', tipo: 'artigo-evento', qualis: 'A3', creditos: 2, situacao: 'planejada', semestre: '2028/1', titulo: 'X' }];
  const r = avaliar(regras, p, 'plano');
  assert.equal(r.totais.disciplinas, 22);
  assert.equal(r.totais.total, 22 + 2 + 2 + 2);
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

test('produção tecnológica: 1 por tipo e até 4 créditos no grupo', () => {
  const p = {
    aluno: { ingresso: '2027/1' },
    producoes: [
      { id: 'p1', tipo: 'software', creditos: 3, semestre: '2027/1' },
      { id: 'p2', tipo: 'software', creditos: 2, semestre: '2027/2' },
      { id: 'p3', tipo: 'patente', creditos: 4, semestre: '2027/2' },
    ],
  };
  const r = avaliar(regras, p);
  assert.equal(r.itens.p1.contabilizado, 3);
  assert.equal(r.itens.p2.contabilizado, 0);
  assert.equal(r.itens.p3.contabilizado, 1);
  assert.equal(r.totais.producao, 4);
});

test('total de produções limitado a 12 créditos', () => {
  const p = { aluno: { ingresso: '2027/1' }, producoes: [1, 2, 3, 4].map((i) => ({ id: `a${i}`, tipo: 'artigo-periodico', creditos: 4, qualis: 'B1', semestre: '2027/2' })) };
  const r = avaliar(regras, p);
  assert.equal(r.totais.producao, 12);
  assert.equal(r.itens.a4.contabilizado, 0);
  assert.equal(chk(r, 'publicacao').ok, false);
});

test('modo de créditos fixo ignora o valor digitado; editável respeita min e max', () => {
  assert.equal(creditosDaProducao(regras, { tipo: 'relatorio-tecnico', creditos: 9 }), 1);
  assert.equal(creditosDaProducao(regras, { tipo: 'software', creditos: 9 }), 4);
  assert.equal(creditosDaProducao(regras, { tipo: 'software' }), 2);
});

test('modo qualis usa a tabela do tipo', () => {
  const r2 = structuredClone(regras);
  r2.producao.grupos[0].tipos[0].creditos = { modo: 'qualis', tabela: { A1: 6, A2: 5 } };
  assert.equal(creditosDaProducao(r2, { tipo: 'artigo-periodico', qualis: 'A2' }), 5);
  assert.equal(creditosDaProducao(r2, { tipo: 'artigo-periodico', qualis: 'B1' }), 0);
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
  r2.producao.grupos[0].tipos[0].creditos = { modo: 'fixo' };
  const e = validarRegras(r2);
  assert.ok(e.some((x) => x.includes('repetido')));
  assert.ok(e.some((x) => x.includes('grupo inexistente')));
  assert.ok(e.some((x) => x.includes('valor')));
});
