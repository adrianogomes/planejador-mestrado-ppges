import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { avaliar, validarRegras, posicaoNoCurso, calcularProducoes, valorProducao, migrarProducao, migrarProducoes, migrarDisciplinas } = require('../js/engine.js');
const { casos } = JSON.parse(readFileSync(new URL('./casos-in3.json', import.meta.url), 'utf8'));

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
  p.producoes = [{ id: 'p1', categoria: 'artigo', classes: ['regional'], qualis: 'A3', situacao: 'planejada', semestre: '2028/1', titulo: 'Artigo fictício' }];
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
  const art = r2.producao.capitulos[0].categorias[0];
  art.calculo = 'outro';
  art.classes[0].secao = 'inexistente';
  r2.producao.capitulos.at(-1).tetosCompartilhados[0].categorias.push('nao-existe');
  const e = validarRegras(r2);
  assert.ok(e.some((x) => x.includes('repetido')));
  assert.ok(e.some((x) => x.includes('grupo inexistente')));
  assert.ok(e.some((x) => x.includes('"calculo"')));
  assert.ok(e.some((x) => x.includes('seção inexistente')));
  assert.ok(e.some((x) => x.includes('categoria inexistente')));
});

test('validarRegras recusa o formato antigo de produções', () => {
  const r2 = structuredClone(regras);
  r2.producao = { maxCreditos: 12, grupos: [] };
  assert.ok(validarRegras(r2).some((x) => x.includes('producao.capitulos')));
});

// ---------- IN III atualizada: casos da especificação (dados fictícios) ----------
for (const k of casos) {
  test(`IN III ${k.id}: ${k.descricao}`, () => {
    const r = calcularProducoes(regras.producao, k.producoes, k.opts);
    assert.equal(r.total, k.esperado.total);
    for (const [id, v] of Object.entries(k.esperado.itens)) assert.equal(r.porItem[id]?.contabilizado ?? 0, v, `item ${id}`);
  });
}

const prod = (id, categoria, extra = {}) => ({ id, categoria, titulo: `Produção fictícia ${id}`, semestre: '2027/2', situacao: 'planejada', ...extra });

test('estágio em docência fica fora do teto de 12 das produções', () => {
  assert.equal(regras.producao.estagioContaNoTeto, false);
  const p = { aluno: { ingresso: '2027/1' }, estagio: [{ id: 'e', creditos: 4, semestre: '2027/1' }], producoes: [prod('a', 'artigo', { classes: ['internacional'], qualis: 'A1' })] };
  const r = avaliar(regras, p);
  assert.equal(r.totais.estagio, 4);
  assert.equal(r.totais.producao, 12);
  assert.equal(r.checks.find((c) => c.id === 'producao').alvo, 12);
});

test('se a regra mudar para o estágio contar no teto, sobram 8 para produções', () => {
  const r2 = structuredClone(regras);
  r2.producao.estagioContaNoTeto = true;
  const p = { aluno: { ingresso: '2027/1' }, estagio: [{ id: 'e', creditos: 4, semestre: '2027/1' }], producoes: [prod('a', 'artigo', { classes: ['internacional'], qualis: 'A1' })] };
  const r = avaliar(r2, p);
  assert.equal(r.totais.producao, 8);
  assert.equal(r.itens.a.informado, 12);
  assert.ok(r.itens.a.avisos.some((x) => x.includes('aproveitamento total')));
});

test('avaliar soma produções ao total e cria um limite por nível usado', () => {
  const p = {
    aluno: { ingresso: '2027/1' },
    producoes: [
      prod('n1', 'artigo', { classes: ['nacional-principal'] }),
      prod('n2', 'artigo', { classes: ['nacional-workshop'] }),
      prod('n3', 'artigo', { classes: ['nacional-principal'] }),
      prod('pj', 'projeto', { classes: ['pdi'] }),
      prod('ex', 'experiencia', { classes: ['mobilidade-internacional'] }),
      prod('rp', 'representacao', { classes: ['representacao-discente'] }),
    ],
  };
  const r = avaliar(regras, p);
  const lim = (id) => r.checks.find((c) => c.id === id);
  assert.equal(lim('producao-sec-artigo-nacional').atual, 8);
  assert.equal(r.itens.n3.contabilizado, 1);
  assert.equal(lim('producao-comp-projeto-experiencia').atual, 2);
  assert.equal(r.itens.ex.contabilizado, 0);
  assert.equal(lim('producao-cap-ppges').atual, 3);
  assert.equal(r.totais.producao, 11);
  assert.equal(chk(r, 'total').composicao.producao, 11);
});

test('modo "só o concluído" conta só produções com créditos validados', () => {
  const p = { aluno: { ingresso: '2027/1' }, producoes: [prod('a', 'livro', { classes: ['capitulo'], situacao: 'aceita' }), prod('b', 'livro', { classes: ['capitulo'], situacao: 'validada' })] };
  const r = avaliar(regras, p, 'atual');
  assert.equal(r.totais.producao, 4);
  assert.equal(r.itens.a.conta, false);
});

test('requisito da defesa: artigo Qualis A1 a A4 ou outra produção marcada relevante', () => {
  const base = { aluno: { ingresso: '2027/1' } };
  assert.ok(chk(avaliar(regras, { ...base, producoes: [prod('a', 'artigo', { classes: ['nacional-principal'], qualis: 'A2' })] }), 'publicacao').ok);
  assert.equal(chk(avaliar(regras, { ...base, producoes: [prod('a', 'artigo', { classes: ['internacional'], qualis: 'B1' })] }), 'publicacao').ok, false);
  assert.equal(chk(avaliar(regras, { ...base, producoes: [prod('a', 'artigo', { classes: ['internacional'], qualis: 'A1', autoria: { comOrientador: false } })] }), 'publicacao').ok, false);
  assert.ok(chk(avaliar(regras, { ...base, producoes: [prod('s', 'software', { classes: ['registro'], relevante: true })] }), 'publicacao').ok);
});

test('valor de uma produção sozinha, para a tela', () => {
  assert.equal(valorProducao(regras, prod('a', 'software', { classes: ['registro'], bonus: ['adocao', 'impacto', 'premiacao'] })), 6);
  assert.equal(valorProducao(regras, prod('b', 'extensao', { horas: 31 })), 2);
  assert.equal(valorProducao(regras, prod('c', 'artigo', { classes: ['internacional'], qualis: 'A2', fatores: ['curto', 'premiado'] })), 7.5);
});

test('migração de planos salvos com as regras antigas', () => {
  const antigos = [
    { id: 'a', tipo: 'artigo-periodico', qualis: 'B1', creditos: 4, titulo: 'Fictício' },
    { id: 'b', tipo: 'artigo-evento', qualis: 'A3', creditos: 2 },
    { id: 'c', tipo: 'artigo-evento', qualis: 'B2', creditos: 2 },
    { id: 'd', tipo: 'software', creditos: 3 },
    { id: 'e', tipo: 'patente', creditos: 2 },
    { id: 'f', tipo: 'relatorio-tecnico' },
    { id: 'g', tipo: 'material-didatico' },
    { id: 'h', tipo: 'produto-processo', creditos: 2 },
    { id: 'i', tipo: 'representacao-discente' },
    { id: 'j', tipo: 'organizacao-evento' },
    { id: 'k', tipo: 'tipo-que-nao-existe' },
    { id: 'l', categoria: 'artigo', classes: ['regional'] },
  ];
  const { producoes, migradas } = migrarProducoes(antigos, regras);
  assert.equal(migradas, 11);
  const por = Object.fromEntries(producoes.map((p) => [p.id, p]));
  assert.deepEqual([por.a.categoria, por.a.classes, por.a.qualis], ['artigo', ['internacional'], 'B1']);
  assert.deepEqual(por.b.classes, ['internacional']);
  assert.deepEqual(por.c.classes, ['nacional-principal']);
  assert.deepEqual([por.d.categoria, por.d.classes], ['software', []]);
  assert.deepEqual(por.e.classes, ['patente']);
  assert.deepEqual([por.f.categoria, por.f.classes], ['documento-tecnico', ['relatorio']]);
  assert.deepEqual(por.g.classes, ['manual']);
  assert.equal(por.h.categoria, 'produto-tecnologico');
  assert.deepEqual([por.i.categoria, por.i.classes], ['representacao', ['representacao-discente']]);
  assert.deepEqual([por.j.categoria, por.j.classes], ['organizacao-evento', ['organizacao']]);
  assert.equal(por.k.categoria, '');
  assert.ok(producoes.slice(0, 11).every((p) => p.migrado && p.tipoAntigo && !('tipo' in p) && !('creditos' in p)));
  assert.equal(por.a.creditosAntigos, 4);
  assert.equal(por.l, antigos[11]);
  assert.equal(antigos[0].tipo, 'artigo-periodico'); // não altera o original
  assert.equal(migrarProducao(antigos[0], regras).categoria, 'artigo');
});

test('avaliar aceita plano antigo sem migrar antes', () => {
  const r = avaliar(regras, { aluno: { ingresso: '2027/1' }, producoes: [{ id: 'x', tipo: 'relatorio-tecnico', semestre: '2027/2', situacao: 'planejada' }] });
  assert.equal(r.totais.producao, 1);
});

test('códigos: Adversarial AL5175, Estágio AL5148, Seminário AL5178', () => {
  const adv = regras.catalogo.find((d) => d.nome === 'Engenharia de Software Adversarial');
  assert.deepEqual([adv.id, adv.codigo, adv.observacao], ['AL5175', 'AL5175', undefined]);
  assert.equal(regras.estagio.codigo, 'AL5148');
  assert.equal(regras.seminario.codigo, 'AL5178');
});

test('plano salvo com o id antigo ES-ADVERSARIAL continua abrindo', () => {
  const antigas = [{ id: 'd1', catalogoId: 'ES-ADVERSARIAL', codigo: '', nome: 'Engenharia de Software Adversarial', creditos: 4, grupo: 'II' }, { id: 'd2', catalogoId: 'AL5084', codigo: 'AL5084' }, { id: 'd3', catalogoId: null, nome: 'Outra fictícia' }];
  const [a, b, c] = migrarDisciplinas(antigas, regras);
  assert.deepEqual([a.catalogoId, a.codigo], ['AL5175', 'AL5175']);
  assert.equal(b, antigas[1]);
  assert.equal(c, antigas[2]);
  assert.equal(antigas[0].catalogoId, 'ES-ADVERSARIAL');
});
