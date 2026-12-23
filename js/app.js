// Telas do planejador: estado, renderização e eventos.
(function () {
  'use strict';
  const E = window.PPGES;
  const { esc, uid, armazenamento, avisar, listaSemestres, fmt, semestreAtual } = window.Util;
  const crs = (n) => `${fmt(n)} ${Number(n) === 1 ? 'crédito' : 'créditos'}`;

  const CHAVE_PLANO = 'ppges-planejador:plano:v1';
  const CHAVE_REGRAS = 'ppges-planejador:regras:v1';
  const CHAVE_MODO = 'ppges-planejador:modo';
  const CHAVE_TEMA = 'ppges-planejador:tema';
  const CHAVE_ALUNO_ABERTO = 'ppges-planejador:aluno-aberto';

  // ---------- Tema claro / escuro ----------
  const TEMAS = ['auto', 'claro', 'escuro'];
  const NOME_TEMA = { auto: 'automático (segue o sistema)', claro: 'claro', escuro: 'escuro' };
  function aplicarTema(tema) {
    const raiz = document.documentElement;
    if (tema === 'claro') raiz.dataset.theme = 'light';
    else if (tema === 'escuro') raiz.dataset.theme = 'dark';
    else delete raiz.dataset.theme;
    const nome = document.getElementById('tema-nome');
    if (nome) nome.textContent = `${NOME_TEMA[tema][0].toUpperCase()}${NOME_TEMA[tema].slice(1)}. Toque para trocar.`;
  }
  function temaAtual() {
    const t = armazenamento.ler(CHAVE_TEMA);
    return TEMAS.includes(t) ? t : 'auto';
  }

  const estado = {
    oficiais: window.REGRAS_PPGES,
    regras: null,
    personalizadas: false,
    plano: null,
    modo: 'plano',
    grupoAtivo: null,
    resultado: null,
    ementas: new Set(),
    semAbertos: new Set(),
    prodAbertas: new Set(), // produções ficam recolhidas; só a que está sendo editada abre
    ultimoSemestre: null, // último semestre escolhido pelo aluno: novos itens entram nele
    salvoEm: null,
  };

  // ---------- Estado e persistência ----------
  function planoVazio() {
    return {
      aluno: { nome: '', matricula: '', email: '', orientador: '', coorientador: '', ingresso: '', observacoes: '' },
      disciplinas: [], estagio: [], seminarios: [], producoes: [], requisitos: {},
    };
  }

  function normalizarPlano(p) {
    const v = planoVazio();
    p = p && typeof p === 'object' ? p : {};
    return {
      aluno: { ...v.aluno, ...(p.aluno || {}) },
      disciplinas: Array.isArray(p.disciplinas) ? E.migrarDisciplinas(p.disciplinas, estado.regras) : [],
      estagio: Array.isArray(p.estagio) ? p.estagio : [],
      seminarios: Array.isArray(p.seminarios) ? p.seminarios : [],
      producoes: Array.isArray(p.producoes) ? E.migrarProducoes(p.producoes, estado.regras).producoes : [],
      requisitos: p.requisitos && typeof p.requisitos === 'object' ? p.requisitos : {},
    };
  }

  function salvar() {
    const ind = document.getElementById('indicador-salvo');
    if (!armazenamento.gravar(CHAVE_PLANO, estado.plano)) {
      document.body.dataset.semArmazenamento = '1';
      if (ind) { ind.textContent = 'Não foi possível salvar neste navegador. Use “Baixar arquivo”.'; ind.dataset.erro = '1'; }
      return;
    }
    estado.salvoEm = new Date();
    if (ind) {
      const h = estado.salvoEm.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      ind.textContent = `Salvo neste navegador às ${h}`;
      delete ind.dataset.erro;
    }
  }

  function definirRegras(regras, personalizadas) {
    estado.regras = regras;
    estado.personalizadas = personalizadas;
    document.getElementById('faixa-regras').hidden = !personalizadas;
    document.getElementById('versao-regras').textContent =
      `Regras: ${regras.versao || 's/ versão'}${personalizadas ? ' (personalizadas)' : ''}.`;
    if (!estado.grupoAtivo || !regras.grupos.some((g) => g.id === estado.grupoAtivo)) estado.grupoAtivo = regras.grupos[0]?.id;
  }

  function iniciar() {
    if (!estado.oficiais) {
      document.getElementById('conteudo').innerHTML = '<p class="cartao">Não foi possível carregar as regras (data/regras.js).</p>';
      return;
    }
    const custom = armazenamento.ler(CHAVE_REGRAS);
    if (custom && E.validarRegras(custom).length === 0) definirRegras(custom, true);
    else {
      definirRegras(estado.oficiais, false);
      if (custom) setTimeout(() => avisar('As regras personalizadas salvas neste navegador usam o formato antigo de produções. Voltei às regras oficiais da IN III atualizada.', 'info'), 0);
    }
    const salvo = armazenamento.ler(CHAVE_PLANO);
    const migradas = E.migrarProducoes(salvo?.producoes, estado.regras).migradas;
    estado.plano = normalizarPlano(salvo);
    if (migradas) setTimeout(() => avisar(`${migradas} ${migradas === 1 ? 'produção foi convertida' : 'produções foram convertidas'} para as categorias da IN III atualizada. Confira cada uma em Produções.`, 'info'), 0);
    if (!estado.plano.aluno.ingresso) estado.plano.aluno.ingresso = semestreAtual();
    estado.modo = armazenamento.ler(CHAVE_MODO) === 'atual' ? 'atual' : 'plano';
    // Dados do aluno: abre recolhido quando o nome já está preenchido, a menos que o aluno tenha escolhido outra coisa.
    const alunoAberto = armazenamento.ler(CHAVE_ALUNO_ABERTO);
    estado.alunoAberto = typeof alunoAberto === 'boolean' ? alunoAberto : !String(estado.plano.aluno.nome ?? '').trim();
    aplicarTema(temaAtual());
    document.getElementById('aviso-legal-texto').textContent = window.Util.AVISO_LEGAL;
    ligarEventos();
    render();
  }

  // ---------- Helpers de formulário ----------
  const R = () => estado.regras;
  const semestres = (extra) => listaSemestres(estado.plano.aluno.ingresso, extra ? [extra] : []);

  function rotuloSemestre(s) {
    const pos = E.posicaoNoCurso(estado.plano.aluno.ingresso, s);
    if (pos == null) return s;
    if (pos < 1) return `${s} · antes do ingresso`;
    return `${s} · ${pos}º sem.`;
  }

  function selectSemestre(bind, valor, { vazio = false, rotulo = 'Semestre' } = {}) {
    const ops = semestres(valor).map((s) => `<option value="${s}" ${s === valor ? 'selected' : ''}>${esc(rotuloSemestre(s))}</option>`).join('');
    return `<label class="campo campo-sem"><span>${rotulo}</span><select data-bind="${bind}">${vazio ? `<option value="">—</option>` : ''}${ops}</select></label>`;
  }

  function selectSituacao(bind, categoria, valor, filtro = () => true) {
    const ops = (R().situacoes[categoria] || []).filter(filtro)
      .map((s) => `<option value="${s.id}" ${s.id === valor ? 'selected' : ''}>${esc(s.nome)}</option>`).join('');
    return `<label class="campo"><span>Situação</span><select data-bind="${bind}">${ops}</select></label>`;
  }

  function avisosItemInterno(id) {
    const it = estado.resultado?.itens[id];
    if (!it || !it.avisos.length) return '';
    return `<ul class="avisos-item">${it.avisos.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>`;
  }
  function avisosItem(id) {
    return `<div data-avisos="${esc(id)}">${avisosItemInterno(id)}</div>`;
  }


  function chipContaInterno(id) {
    const it = estado.resultado?.itens[id];
    if (!it) return '';
    if (!it.conta) return `<span class="chip chip-neutro" title="Não conta no modo selecionado">não conta</span>`;
    if (it.informado != null && it.contabilizado < it.informado) return `<span class="chip chip-alerta">vale ${fmt(it.informado)} · conta ${fmt(it.contabilizado)}</span>`;
    return `<span class="chip chip-ok">conta ${fmt(it.contabilizado)}</span>`;
  }
  function chipConta(id) {
    return `<span class="chip-slot" data-chip="${esc(id)}">${chipContaInterno(id)}</span>`;
  }


  const nomeGrupo = (id) => R().grupos.find((g) => g.id === id)?.nome || '';

  // ---------- Renderização ----------
  function render() {
    estado.resultado = E.avaliar(R(), estado.plano, estado.modo);
    document.querySelectorAll('button[data-modo]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.modo === estado.modo)));
    document.body.dataset.modo = estado.modo;
    renderAluno();
    renderDisciplinas();
    renderEstagio();
    renderSeminarios();
    renderProducoes();
    renderRequisitos();
    renderPainel();
  }

  // Atualiza painel e indicadores sem recriar os campos (preserva o foco e os cliques).
  function renderParcial() {
    estado.resultado = E.avaliar(R(), estado.plano, estado.modo);
    renderPainel();
    document.querySelectorAll('[data-chip]').forEach((el) => { el.innerHTML = chipContaInterno(el.dataset.chip); });
    document.querySelectorAll('[data-avisos]').forEach((el) => { el.innerHTML = avisosItemInterno(el.dataset.avisos); });
  }

  function renderAluno() {
    const a = estado.plano.aluno;
    const campo = (k, rot, tipo = 'text', extra = '') =>
      `<label class="campo"><span>${rot}</span><input type="${tipo}" data-bind="aluno::${k}" value="${esc(a[k])}" ${extra}></label>`;
    document.getElementById('aluno').innerHTML = `
      <div class="grade grade-3">
        ${campo('nome', 'Nome completo', 'text', 'autocomplete="name"')}
        ${campo('matricula', 'Matrícula')}
        ${campo('email', 'E-mail', 'email', 'autocomplete="email"')}
        ${campo('orientador', 'Orientador(a)')}
        ${campo('coorientador', 'Coorientador(a)')}
        ${selectSemestre('aluno::ingresso', a.ingresso, { rotulo: 'Semestre de ingresso' })}
      </div>
      <label class="campo"><span>Observações</span><textarea rows="2" data-bind="aluno::observacoes">${esc(a.observacoes)}</textarea></label>`;
    aplicarAlunoAberto();
  }

  // Recolhido, o cartão mostra só uma linha com nome, ingresso e orientação.
  function aplicarAlunoAberto() {
    const a = estado.plano.aluno;
    const aberto = estado.alunoAberto;
    document.getElementById('aluno').hidden = !aberto;
    document.getElementById('sec-aluno').classList.toggle('recolhido', !aberto);
    document.querySelector('[data-acao="alternar-aluno"]').setAttribute('aria-expanded', String(aberto));
    const resumo = document.getElementById('resumo-aluno');
    resumo.hidden = aberto;
    if (!aberto) {
      const txt = (v) => String(v ?? '').trim();
      resumo.textContent = [
        txt(a.nome) || 'Nome não informado',
        txt(a.matricula) && `Matrícula ${txt(a.matricula)}`,
        txt(a.ingresso) && `Ingresso ${txt(a.ingresso)}`,
        txt(a.orientador) && `Orientação: ${txt(a.orientador)}`,
      ].filter(Boolean).join(' · ');
    }
  }

  // Ementa: link abaixo do nome; o texto abre numa caixa na largura do cartão.
  function linkEmenta(chave, catalogoId) {
    const d = R().catalogo.find((x) => x.id === catalogoId);
    if (!d?.ementa) return '<span class="sem-ementa">ementa não informada</span>';
    const aberta = estado.ementas.has(chave);
    return `<button type="button" class="link-ementa" data-acao="ementa" data-chave="${esc(chave)}" aria-expanded="${aberta}">${aberta ? 'ocultar ementa' : 'ver ementa'}</button>`;
  }
  function caixaEmenta(chave, catalogoId) {
    const d = R().catalogo.find((x) => x.id === catalogoId);
    if (!d?.ementa || !estado.ementas.has(chave)) return '';
    return `<div class="ementa">${esc(d.ementa)}</div>`;
  }

  function renderDisciplinas() {
    const regras = R();
    const D = regras.disciplinas;
    const mins = Object.entries(D.minimosPorGrupo || {}).map(([g, m]) => `${m} no Grupo ${g}`).join(', ');
    document.getElementById('dica-disc').textContent = `Mínimo de ${D.minimoTotal} créditos${mins ? `, com pelo menos ${mins}` : ''}.`;
    const escolhidas = new Set(estado.plano.disciplinas.map((d) => d.catalogoId).filter(Boolean));
    const porGrupo = estado.resultado.totais.porGrupo;

    const abas = regras.grupos.map((g) => {
      const n = estado.plano.disciplinas.filter((d) => d.grupo === g.id).length;
      const cr = porGrupo[g.id] || 0;
      const min = D.minimosPorGrupo?.[g.id];
      let classe = 'g-livre', status = 'sem mínimo';
      if (min != null) {
        if (cr >= min) { classe = 'g-ok'; status = `✓ mínimo de ${crs(min)} atingido`; }
        else { classe = 'g-falta'; status = `faltam ${crs(min - cr)} (mínimo ${min})`; }
      }
      const nomeExtra = g.nome && g.nome !== `Grupo ${g.id}` ? `<small>${esc(g.nome)}</small>` : '';
      return `<button type="button" class="aba-grupo ${classe}" data-acao="grupo" data-grupo="${g.id}" aria-pressed="${g.id === estado.grupoAtivo}">
        <strong>Grupo ${esc(g.id)}</strong>${nomeExtra}
        <span class="aba-contador">${crs(cr)}${n ? ` · ${n} ${n === 1 ? 'disciplina' : 'disciplinas'}` : ''}</span>
        <span class="aba-status">${status}</span></button>`;
    }).join('');

    const lista = regras.catalogo.filter((d) => d.grupo === estado.grupoAtivo).map((d) => {
      const ja = escolhidas.has(d.id);
      return `<li class="catalogo-item ${ja ? 'escolhida' : ''}">
        <span class="cod">${esc(d.codigo || '—')}</span>
        <span class="nome">${esc(d.nome)}${d.observacao ? ` <small class="obs">${esc(d.observacao)}</small>` : ''}
          <span class="sob-nome">${linkEmenta(`cat:${d.id}`, d.id)}</span></span>
        <span class="cr">${crs(d.creditos)}</span>
        <button type="button" class="btn btn-pequeno ${ja ? 'btn-fantasma' : ''}" data-acao="${ja ? 'remover-cat' : 'add-disc'}" data-id="${esc(d.id)}" aria-label="${ja ? 'Remover' : 'Adicionar'} ${esc(d.nome)}">${ja ? 'Remover' : '+ Adicionar'}</button>
        ${caixaEmenta(`cat:${d.id}`, d.id)}
      </li>`;
    }).join('') || '<li class="vazio">Nenhuma disciplina listada neste grupo.</li>';

    const itens = [...estado.plano.disciplinas].sort((a, b) => E.compararSemestres(a.semestre, b.semestre));
    const linha = (d) => {
      const livre = !d.catalogoId;
      const b = (campo) => `disciplinas:${d.id}:${campo}`;
      const grupoSel = `<select data-bind="${b('grupo')}" aria-label="Grupo">${regras.grupos.map((g) => `<option value="${g.id}" ${g.id === d.grupo ? 'selected' : ''}>Grupo ${g.id}</option>`).join('')}</select>`;
      return `<div class="item-linha ${estado.resultado.itens[d.id]?.conta ? '' : 'item-inativo'}">
        <div class="item-titulo">
          ${livre
            ? `<div class="grade grade-livre">
                <label class="campo"><span>Nome da disciplina</span><input data-bind="${b('nome')}" value="${esc(d.nome)}" placeholder="Ex.: disciplina cursada em outro programa"></label>
                <label class="campo campo-curto"><span>Código</span><input data-bind="${b('codigo')}" value="${esc(d.codigo)}"></label>
                <label class="campo campo-curto"><span>Créditos</span><input type="number" min="0" step="1" data-bind="${b('creditos')}" value="${esc(d.creditos)}"></label>
                <label class="campo campo-curto"><span>Grupo</span>${grupoSel}</label>
              </div>`
            : `<div class="titulo-disc"><div><span class="cod">${esc(d.codigo || '—')}</span> <strong>${esc(d.nome)}</strong>
               <span class="chip chip-grupo">Grupo ${esc(d.grupo)}</span> <span class="chip">${crs(Number(d.creditos) || 0)}</span></div>
               <div class="sob-nome">${linkEmenta(`plano:${d.id}`, d.catalogoId)}</div></div>`}
        </div>
        ${livre ? '' : caixaEmenta(`plano:${d.id}`, d.catalogoId)}
        <div class="item-campos">
          ${selectSemestre(b('semestre'), d.semestre)}
          ${selectSituacao(b('situacao'), 'disciplina', d.situacao)}
          ${chipConta(d.id)}
          <button type="button" class="btn btn-icone btn-fantasma" data-acao="remover" data-col="disciplinas" data-id="${d.id}" aria-label="Remover disciplina">✕</button>
        </div>
        ${avisosItem(d.id)}
      </div>`;
    };
    const porSem = new Map();
    for (const d of itens) {
      const k = d.semestre || '';
      if (!porSem.has(k)) porSem.set(k, []);
      porSem.get(k).push(d);
    }
    const blocos = [...porSem.entries()].map(([s, ds]) => {
      const cr = ds.reduce((t, d) => t + (estado.resultado.itens[d.id]?.contabilizado || 0), 0);
      return `<div class="sem-bloco">
        <h4 class="sem-cab"><span>${esc(s ? rotuloSemestre(s) : 'Sem semestre')}</span><span>${ds.length} ${ds.length === 1 ? 'disciplina' : 'disciplinas'} · ${crs(cr)}</span></h4>
        ${ds.map(linha).join('')}
      </div>`;
    }).join('');
    const totalCr = estado.resultado.totais.disciplinas;

    document.getElementById('disciplinas').innerHTML = `
      <div class="abas-grupos" role="group" aria-label="Escolha o grupo para ver as disciplinas">${abas}</div>
      <ul class="catalogo" aria-label="Disciplinas do Grupo ${esc(estado.grupoAtivo)}">${lista}</ul>
      <div class="barra-acoes">
        <button type="button" class="btn btn-pequeno" data-acao="add-disc-livre">+ Outra disciplina</button>
        <span class="dica">Componentes não listados contam no Grupo ${esc(regras.disciplinas.grupoOutras || 'IV')} (IN II, Seção III, 3). Use “Aproveitada” para disciplinas de outros programas ou cursadas como aluno especial.</span>
      </div>
      <div class="plano-disc">
        <div class="plano-disc-cab">
          <h3>Disciplinas no plano</h3>
          <span class="plano-disc-resumo"><strong>${itens.length}</strong> ${itens.length === 1 ? 'disciplina' : 'disciplinas'} · <strong>${fmt(totalCr)}</strong> de ${D.minimoTotal} créditos em disciplinas</span>
        </div>
        ${blocos || '<p class="vazio">Nenhuma disciplina escolhida ainda. Use a lista acima.</p>'}
      </div>`;
  }

  function renderAtividade(col, cfg, alvo, permiteDispensa) {
    const lista = estado.plano[col];
    const maxEd = cfg.maxEdicoes;
    const linhas = lista.map((a, i) => {
      const b = (campo) => `${col}:${a.id}:${campo}`;
      const sit = E.situacao(R(), 'atividade', a.situacao);
      const horas = col === 'seminarios' && cfg.horasPorCredito
        ? `<label class="campo campo-curto"><span>Horas cert.</span><input type="number" min="0" step="1" data-bind="${b('horas')}" value="${esc(a.horas)}" title="1 crédito a cada ${cfg.horasPorCredito} horas certificadas"></label>` : '';
      return `<div class="item-linha ${estado.resultado.itens[a.id]?.conta ? '' : 'item-inativo'}">
        <div class="item-campos item-campos-largo">
          <span class="ordinal">${i + 1}</span>
          ${selectSemestre(b('semestre'), a.semestre)}
          ${horas}
          <label class="campo campo-curto"><span>Créditos</span><input type="number" min="0" max="${cfg.max}" step="1" data-bind="${b('creditos')}" value="${esc(a.creditos)}" ${sit.dispensa ? 'disabled' : ''}></label>
          ${selectSituacao(b('situacao'), 'atividade', a.situacao, (s) => permiteDispensa || !s.dispensa)}
          <label class="campo campo-flex"><span>Descrição</span><input data-bind="${b('descricao')}" value="${esc(a.descricao)}" placeholder="${col === 'estagio' ? 'Disciplina e turma, supervisor' : 'Edição do seminário'}"></label>
          ${sit.dispensa ? '<span class="chip chip-ok">dispensa</span>' : chipConta(a.id)}
          <button type="button" class="btn btn-icone btn-fantasma" data-acao="remover" data-col="${col}" data-id="${a.id}" aria-label="Remover">✕</button>
        </div>
        ${avisosItem(a.id)}
      </div>`;
    }).join('');
    const cheio = maxEd && lista.length >= maxEd;
    document.getElementById(alvo).innerHTML = `
      ${linhas || '<p class="vazio">Nada planejado ainda.</p>'}
      <div class="barra-acoes">
        <button type="button" class="btn btn-pequeno" data-acao="add-atividade" data-col="${col}" ${cheio ? 'disabled' : ''}>+ Adicionar ${col === 'estagio' ? 'estágio' : 'edição'}</button>
        ${cheio ? `<span class="dica">Máximo de ${maxEd} edições.</span>` : ''}
      </div>`;
  }

  function renderEstagio() {
    const c = R().estagio;
    document.getElementById('nome-estagio').textContent = c.nome;
    document.getElementById('dica-est').textContent = `${c.codigo ? `${c.codigo} · ` : ''}De ${c.min} a ${c.max} créditos.${c.permiteDispensa ? ' Pode haver dispensa por experiência prévia no ensino superior (IN VI, Art. 5º).' : ''}`;
    renderAtividade('estagio', c, 'estagio', !!c.permiteDispensa);
  }

  function renderSeminarios() {
    const c = R().seminario;
    document.getElementById('nome-seminario').textContent = c.nome;
    document.getElementById('dica-sem').textContent = `${c.codigo ? `${c.codigo} · ` : ''}Apresentar em pelo menos uma edição. De ${c.min} a ${c.max} créditos${c.horasPorCredito ? `, 1 crédito a cada ${c.horasPorCredito} horas certificadas` : ''}. Não pode ser aproveitado de outro programa.`;
    renderAtividade('seminarios', c, 'seminarios', false);
  }

  const fmtCr = (v) => crs(v);
  const caixa = (bind, marcado, rotulo, extra = '') => `<label class="check"><input type="checkbox" data-bind="${bind}" ${marcado ? 'checked' : ''} ${extra}> ${rotulo}</label>`;
  const temId = (lista, id) => (lista || []).includes(id);

  function rotuloClasse(c) {
    if (c.porQualis) return `${c.nome} · ${Object.entries(c.porQualis).map(([q, v]) => `${q} ${fmt(v)}`).join(', ')}, outros ${fmt(c.outros)}`;
    return `${c.nome} · ${fmtCr(c.creditos)}`;
  }

  // Tetos que valem para a categoria, do mais amplo ao do item.
  function chipsLimites(regras, cap, cat) {
    const P = regras.producao;
    const comp = (cap.tetosCompartilhados || []).find((t) => t.categorias.includes(cat.id));
    const nomeCat = (id) => (cap.categorias || []).find((c) => c.id === id)?.nome || id;
    return [
      P.tetoGlobal != null ? `total de produções até ${fmt(P.tetoGlobal)}` : '',
      cap.teto != null ? `${cap.nome} até ${fmt(cap.teto)}` : '',
      comp ? `${comp.categorias.map(nomeCat).join(' + ')} até ${fmt(comp.teto)}` : '',
      cat.teto != null ? `${cat.nome} até ${fmt(cat.teto)}` : '',
      ...(cat.secoes || []).map((s) => `${s.nome} até ${fmt(s.teto)}`),
      cat.acumulo === 'maior' ? 'conta só a maior no curso' : '',
      cat.tetoBase != null && cat.calculo === 'baseBonus' ? `base até ${fmt(cat.tetoBase)}` : '',
      cat.tetoBonus != null ? `bônus até ${fmt(cat.tetoBonus)}` : '',
      cat.tetoPorItem != null ? `até ${fmt(cat.tetoPorItem)} por item` : '',
    ].filter(Boolean).map((x) => `<span class="chip chip-neutro">${esc(x)}</span>`).join('');
  }

  // Campos que dependem de como a categoria calcula os créditos.
  function camposCalculo(regras, cat, p, b) {
    const lista = (campo, itens, titulo, rotulo = (x) => `${x.nome} · ${x.creditos > 0 ? '+' : ''}${fmtCr(x.creditos)}`) => itens?.length
      ? `<fieldset class="prod-opcoes"><legend>${esc(titulo)}</legend>${itens.map((x) => caixa(b(`+${campo}=${x.id}`), temId(p[campo], x.id), esc(rotulo(x)))).join('')}</fieldset>` : '';
    switch (cat.calculo) {
      case 'classe': {
        const ops = (cat.classes || []).map((c) => `<option value="${esc(c.id)}" ${temId(p.classes, c.id) ? 'selected' : ''}>${esc(rotuloClasse(c))}</option>`).join('');
        const qualis = cat.id === 'artigo'
          ? `<label class="campo campo-curto"><span>Qualis</span><select data-bind="${b('qualis')}"><option value="">—</option>${regras.qualis.niveis.map((q) => `<option ${q === p.qualis ? 'selected' : ''}>${esc(q)}</option>`).join('')}</select></label>` : '';
        return `<div class="item-campos item-campos-largo">
            <label class="campo campo-flex"><span>Classe</span><select data-bind="${b('classe')}">${(p.classes || []).length ? '' : '<option value="">— escolha —</option>'}${ops}</select></label>
            ${qualis}
          </div>
          ${lista('fatores', cat.fatores, 'Fatores (aplicados antes dos tetos, sem arredondar)', (f) => `${f.nome} · ×${String(f.fator).replace('.', ',')}`)}`;
      }
      case 'baseBonus': {
        const base = [...(cat.base || [])];
        const pares = (cat.mesmoAto || []).filter((par) => par.every((id) => temId(p.bonus, id)));
        return `${lista('classes', base, `Base: vale a maior${cat.tetoBase != null ? `, até ${fmt(cat.tetoBase)}` : ''}. Sem base, a produção vale zero.`)}
          ${lista('bonus', [...(cat.baseOuBonus || []), ...(cat.bonus || [])], `Bônus${cat.tetoBonus != null ? `: somam até ${fmt(cat.tetoBonus)}` : ''}`)}
          ${(cat.baseOuBonus || []).length ? `<p class="dica">${esc(cat.baseOuBonus.map((x) => x.nome).join(', '))}: vale como base quando é o único marco externo; senão, é bônus.</p>` : ''}
          ${pares.map((par) => caixa(b(`mesmoAto=${par.join(',')}`), par.every((id) => temId(p.mesmoAto, id)), `${esc(par.map((id) => (cat.bonus || []).find((x) => x.id === id)?.nome || id).join(' e '))} vieram do mesmo ato (conta uma vez)`)).join('')}`;
      }
      case 'cumulativo': {
        const requer = (cat.classes || []).some((c) => c.requer === 'tracao' && temId(p.classes, c.id));
        return `${lista('classes', cat.classes, 'Classes (somam)')}
          ${requer ? caixa(b('tracao'), p.tracao, 'Tração comprovada: venda ou contratação paga a cliente externo, ou investimento externo') : ''}
          ${lista('bonus', cat.bonus, 'Bônus')}`;
      }
      case 'horas':
        return `<div class="item-campos item-campos-largo">
            <label class="campo campo-curto"><span>Horas certificadas</span><input type="number" min="0" step="1" data-bind="${b('horas')}" value="${esc(p.horas ?? '')}" title="1 crédito a cada ${cat.horasPorCredito} horas, somando as ações"></label>
            <p class="dica">1 crédito a cada ${cat.horasPorCredito} horas, somando todas as ações de extensão${cat.tetoHoras != null ? `, até ${fmt(cat.tetoHoras)}` : ''}.</p>
          </div>
          ${lista('bonus', cat.bonus, 'Bônus (uma vez no curso, com ao menos 1 crédito por horas)')}`;
      case 'edicao':
        return `<div class="item-campos item-campos-largo">
            <label class="campo campo-curto"><span>Edição</span><input data-bind="${b('edicao')}" value="${esc(p.edicao ?? '')}" placeholder="Ex.: 2027"></label>
            <p class="dica">Cada critério conta uma vez por edição, e só com a participação comprovada.</p>
          </div>
          ${lista('criterios', cat.criterios, 'O que você fez nesta edição', (c) => `${c.nome} · ${fmtCr(c.creditos)}${c.substitui ? ' (inclui a apresentação)' : ''}`)}`;
      case 'conselho':
        return `<div class="item-campos item-campos-largo">
            <label class="campo campo-curto"><span>Estimativa de créditos</span><input type="number" min="0" step="0.5" data-bind="${b('creditosConselho')}" value="${esc(p.creditosConselho ?? '')}"></label>
            <p class="dica">O Conselho define a pontuação no pedido. O valor aqui é só uma estimativa.</p>
          </div>`;
      default: return '';
    }
  }

  // produção recolhida numa linha, com quanto vale, quanto conta e o teto que corta.
  function resumoProducao(p, cat, cap) {
    const it = estado.resultado.itens[p.id] || {};
    const sit = E.situacao(R(), 'producao', p.situacao);
    const corte = (it.avisos || []).filter((a) => /^Contam /.test(a)).map((a) => a.replace(/^Contam [\d.,]+: /, ''));
    const outros = (it.avisos || []).filter((a) => !/^Contam /.test(a) && a !== 'Sem semestre definido');
    const vale = it.informado ?? 0, conta = it.conta ? it.contabilizado : 0;
    const motivo = corte.length ? `${conta ? 'Não conta tudo' : 'Não conta'}: o ${corte[corte.length - 1]} já está cheio.` : '';
    return `<article class="producao producao-resumo ${it.conta ? '' : 'item-inativo'}">
      <div class="pr-linha">
        <div class="pr-texto"><strong>${esc(p.titulo || '(sem título)')}</strong>
          <span class="dica">${cat ? `${esc(cap.nome)} › ${esc(cat.nome)}` : 'Escolha a categoria'} · ${esc(p.semestre ? rotuloSemestre(p.semestre) : 'sem semestre')} · ${esc(sit?.nome || '')}</span></div>
        <div class="pr-valor"><span><small>vale</small><b>${fmt(vale)}</b></span><span class="${conta < vale ? 'pr-corta' : ''}"><small>conta</small><b>${fmt(conta)}</b></span></div>
        <button type="button" class="btn btn-pequeno" data-acao="prod-abrir" data-id="${esc(p.id)}">Editar</button>
        <button type="button" class="btn btn-icone btn-fantasma" data-acao="remover" data-col="producoes" data-id="${p.id}" aria-label="Remover produção">✕</button>
      </div>
      ${motivo ? `<p class="pr-motivo">${esc(motivo)}</p>` : ''}
      ${p.migrado ? '<p class="pr-motivo">Convertida das regras antigas: abra para revisar a categoria e os bônus.</p>' : ''}
      ${outros.length ? `<p class="pr-motivo">${esc(outros.join('. '))}</p>` : ''}
    </article>`;
  }

  function renderProducoes() {
    const regras = R();
    const P = regras.producao;
    const capsCats = E.categoriasProducao(regras);
    document.getElementById('dica-prod').textContent =
      `Até ${fmt(P.tetoGlobal)} créditos no total (${P.fonteTetoGlobal}), com tetos próprios por capítulo, categoria e seção. ` +
      `O estágio em docência ${P.estagioContaNoTeto ? 'consome este teto' : 'fica fora deste teto'} e é lançado na seção de estágio. ` +
      'Produções ajudam a completar os créditos, mas não substituem os 12 créditos mínimos em disciplinas.';
    const outros = estado.plano.producoes;

    const cards = [...outros].sort((a, b) => E.compararSemestres(a.semestre, b.semestre)).map((p) => {
      const b = (campo) => `producoes:${p.id}:${campo}`;
      const ref = E.categoriaProducao(regras, p.categoria);
      const cat = ref?.cat, cap = ref?.cap;
      const optsCap = capsCats.map(({ cap: c }) => `<option value="${esc(c.id)}" ${c.id === cap?.id ? 'selected' : ''}>${esc(c.nome)}${c.teto != null ? ` · até ${crs(c.teto)}` : ''}</option>`).join('');
      const doCap = capsCats.find((x) => x.cap.id === cap?.id)?.categorias || [];
      const optsCat = doCap.map((c) => `<option value="${esc(c.id)}" ${c.id === cat?.id ? 'selected' : ''}>${esc(c.nome)}${c.teto != null ? ` · até ${crs(c.teto)}` : ''}</option>`).join('');
      const a = p.autoria || {};
      const pos = E.posicaoNoCurso(estado.plano.aluno.ingresso, p.semestre);
      const anterior = pos != null && pos < 1 && cat?.permiteAnteriorIngresso;
      const autoria = cat ? [
        caixa(b('vinculado'), p.vinculado !== false, 'Vinculada à dissertação, a projeto de P&D&I ou a linha do PPGES'),
        cat.autoria && cat.autoria !== 'nenhuma' && !anterior ? caixa(b('autoria.comOrientador'), a.comOrientador !== false, cat.autoria === 'orientador' ? 'Em coautoria com o orientador' : 'Feita com o orientador') : '',
        cat.autoria === 'orientador-computacao' ? caixa(b('autoria.computacao'), a.computacao !== false, 'Relacionada à Computação') : '',
        anterior ? caixa(b('autoria.docentePPGES'), a.docentePPGES !== false, 'Com docente do PPGES') : '',
        anterior ? caixa(b('autoria.alinhadoProjeto'), a.alinhadoProjeto !== false, 'Alinhada ao projeto de pesquisa (o orientador atesta)') : '',
        cat.id !== 'artigo' ? caixa(b('relevante'), p.relevante, 'Relevante para a defesa (aprovada pelo orientador e Conselho)') : '',
      ].filter(Boolean).join('') : '';
      const mesmos = outros.filter((x) => x.id !== p.id && x.categoria && E.categoriaProducao(regras, x.categoria));
      const mesmoItem = cat && mesmos.length ? `<label class="campo campo-flex"><span>Mesmo item de</span><select data-bind="${b('mesmoItemDe')}" title="Revisão, nova versão, novo depósito, livro e capítulo do mesmo livro: conta só a maior pontuação">
          <option value="">— é um item próprio —</option>${mesmos.map((x) => `<option value="${esc(x.id)}" ${x.id === p.mesmoItemDe ? 'selected' : ''}>${esc(x.titulo || '(sem título)')}</option>`).join('')}</select></label>` : '';
      const percentual = cat?.distribuiCoautores ? `<label class="campo campo-curto"><span>Sua parte (%)</span><input type="number" min="0" max="100" step="1" data-bind="${b('percentual')}" value="${esc(p.percentual ?? '')}" placeholder="100" title="Percentual dos créditos entre os autores discentes do PPGES, indicado pelo orientador (IN III, Art. 3º, § 1º)"></label>` : '';
      const migrado = p.migrado ? `<div class="aviso-migrado"><span>Convertida das regras antigas${p.tipoAntigo ? ` (tipo “${esc(p.tipoAntigo)}”${p.creditosAntigos != null ? `, ${esc(p.creditosAntigos)} créditos informados` : ''})` : ''}. Confira a categoria, a classe e os bônus.</span>
          <button type="button" class="btn btn-pequeno" data-acao="revisado" data-id="${esc(p.id)}">Já revisei</button></div>` : '';
      if (!estado.prodAbertas.has(p.id)) return resumoProducao(p, cat, cap);
      return `<article class="producao ${estado.resultado.itens[p.id]?.conta ? '' : 'item-inativo'}">
        <div class="producao-topo">
          <label class="campo"><span>Capítulo</span><select data-bind="${b('cap')}">${cap ? '' : '<option value="">— escolha —</option>'}${optsCap}</select></label>
          <label class="campo campo-flex"><span>Categoria</span><select data-bind="${b('categoria')}">${cat ? '' : '<option value="">— escolha o capítulo —</option>'}${optsCat}</select></label>
          ${chipConta(p.id)}
          <button type="button" class="btn btn-pequeno" data-acao="prod-abrir" data-id="${esc(p.id)}">Fechar</button>
          <button type="button" class="btn btn-icone btn-fantasma" data-acao="remover" data-col="producoes" data-id="${p.id}" aria-label="Remover produção">✕</button>
        </div>
        ${migrado}
        <label class="campo"><span>Título</span><input data-bind="${b('titulo')}" value="${esc(p.titulo)}" placeholder="Título do artigo, nome do software, atividade…"></label>
        <label class="campo"><span>Descrição</span><textarea rows="2" data-bind="${b('descricao')}" placeholder="Veículo, coautores, link, registro…">${esc(p.descricao)}</textarea></label>
        <div class="item-campos item-campos-largo">
          ${selectSemestre(b('semestre'), p.semestre)}
          ${selectSituacao(b('situacao'), 'producao', p.situacao)}
          ${percentual}
          ${mesmoItem}
        </div>
        ${cat ? camposCalculo(regras, cat, p, b) : ''}
        ${autoria ? `<div class="prod-autoria">${autoria}</div>` : ''}
        ${cat ? `<div class="chips">${chipsLimites(regras, cap, cat)}</div>` : ''}
        ${cat?.observacao ? `<p class="dica">${esc(cat.observacao)}</p>` : ''}
        ${avisosItem(p.id)}
      </article>`;
    }).join('');

    document.getElementById('producoes').innerHTML = `
      ${outros.length ? `<p class="dica pr-ajuda">Cada produção aparece numa linha. Toque em Editar para mudar as respostas.</p>` : ''}
      ${cards || '<p class="vazio">Nenhuma produção planejada. Produções são opcionais e podem completar os créditos restantes.</p>'}
      <div class="barra-acoes"><button type="button" class="btn btn-pequeno" data-acao="add-producao">+ Adicionar produção</button></div>`;
  }

  function renderRequisitos() {
    const regras = R();
    const res = estado.resultado;
    const pub = res.checks.find((c) => c.id === 'publicacao');
    const linhas = regras.requisitos.map((r) => {
      const v = estado.plano.requisitos[r.id] || {};
      return `<div class="req-linha">
        <div class="req-nome"><strong>${esc(r.nome)}</strong><small>${esc(r.fonte)}</small></div>
        ${selectSemestre(`requisitos:${r.id}:semestre`, v.semestre || '', { vazio: true, rotulo: 'Previsto para' })}
        <label class="check"><input type="checkbox" data-bind="requisitos:${r.id}:concluido" ${v.concluido ? 'checked' : ''}> Concluído</label>
      </div>`;
    }).join('');
    document.getElementById('requisitos').innerHTML = `${linhas}
      ${pub ? `<div class="req-linha req-auto">
        <div class="req-nome"><strong>${esc(pub.nome)}</strong><small>${esc(pub.fonte)}</small></div>
        <p class="dica">${pub.ok ? '✓ ' : ''}${esc(pub.detalhe)}${pub.ok ? '' : ' Calculado a partir das produções.'}</p>
      </div>` : ''}`;
  }

  // ---------- Painel ----------
  const COR = { disciplinas: 'cat-disc', estagio: 'cat-est', seminario: 'cat-sem', producao: 'cat-prod' };
  const NOME = { disciplinas: 'Disciplinas', estagio: 'Estágio', seminario: 'Seminário', producao: 'Produções' };

  function anel(atual, alvo) {
    const p = Math.min(1, alvo ? atual / alvo : 0);
    const r = 42, c = 2 * Math.PI * r;
    return `<svg class="anel" viewBox="0 0 100 100" role="img" aria-label="${fmt(atual)} de ${alvo} créditos">
      <circle cx="50" cy="50" r="${r}" class="anel-fundo"/>
      <circle cx="50" cy="50" r="${r}" class="anel-valor ${p >= 1 ? 'completo' : ''}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}"/>
    </svg>`;
  }

  function linhaCheck(c) {
    const temNum = typeof c.atual === 'number' && typeof c.alvo === 'number';
    const pct = temNum && c.alvo ? Math.min(100, (c.atual / c.alvo) * 100) : 0;
    const icone = c.limite ? (c.ok ? '◦' : '!') : c.ok ? '✓' : '✗';
    const classe = c.limite ? (c.ok ? 'limite' : 'falta') : c.ok ? 'ok' : 'falta';
    const valor = temNum ? `${fmt(c.atual)}${c.limite ? ' / máx. ' : ' / '}${fmt(c.alvo)}` : c.ok ? 'atendido' : 'pendente';
    return `<li class="check-linha ${classe}${c.nivel ? ` nivel-${c.nivel}` : ''}" title="${esc(c.fonte || '')}">
      <span class="check-icone" aria-hidden="true">${icone}</span>
      <div class="check-corpo">
        <div class="check-topo"><span>${esc(c.nome)}</span><span class="check-valor">${valor}</span></div>
        ${temNum ? `<div class="mini-barra"><span style="width:${pct}%"></span></div>` : ''}
        ${c.detalhe && (!temNum || !c.ok || c.limite) ? `<small>${esc(c.detalhe)}</small>` : ''}
      </div>
    </li>`;
  }

  function linhaDoTempo(res) {
    const regras = R();
    const ing = E.parseSemestre(estado.plano.aluno.ingresso);
    if (!ing) return '';
    const usados = Object.keys(res.porSemestre).map((s) => E.parseSemestre(s)?.indice).filter((x) => x != null);
    const fim = Math.max(ing.indice + regras.duracaoMaxSemestres - 1, ...usados);
    const ini = Math.min(ing.indice, ...usados);
    const maxTotal = Math.max(8, ...Object.values(res.porSemestre).map((s) => s.total));
    const p = estado.plano;
    // tudo o que cai em cada semestre, num só lugar.
    const doSemestre = (s) => {
      const linha = (nome, tipo, id) => {
        const it = res.itens[id];
        return `<li><span class="tl-tipo">${tipo}</span><span class="tl-nome">${esc(nome)}</span><span class="tl-cr">${it ? (it.conta ? fmt(it.contabilizado) : '—') : ''}</span></li>`;
      };
      const l = [
        ...p.disciplinas.filter((d) => d.semestre === s).map((d) => linha(d.nome || 'Disciplina sem nome', `Grupo ${d.grupo}`, d.id)),
        ...p.estagio.filter((x) => x.semestre === s).map((x) => linha(regras.estagio.nome, 'Estágio', x.id)),
        ...p.seminarios.filter((x) => x.semestre === s).map((x) => linha(regras.seminario.nome, 'Seminário', x.id)),
        ...p.producoes.filter((x) => x.semestre === s).map((x) => linha(x.titulo || 'Produção sem título', 'Produção', x.id)),
        ...(regras.requisitos || []).filter((q) => p.requisitos[q.id]?.semestre === s).map((q) => `<li><span class="tl-tipo">Etapa</span><span class="tl-nome">${esc(q.nome)}${p.requisitos[q.id].concluido ? ' (concluída)' : ''}</span><span class="tl-cr"></span></li>`),
      ];
      return l.length ? `<ul class="tl-lista">${l.join('')}</ul>` : '<p class="dica tl-vazio">Nada planejado neste semestre.</p>';
    };
    let html = '';
    for (let i = ini; i <= fim; i++) {
      const s = E.semestreDeIndice(i);
      const d = res.porSemestre[s] || { total: 0 };
      const pos = i - ing.indice + 1;
      const fora = pos > regras.duracaoMaxSemestres;
      const seg = Object.keys(COR).filter((k) => d[k] > 0)
        .map((k) => `<span class="${COR[k]}" style="width:${(d[k] / maxTotal) * 100}%" title="${NOME[k]}: ${fmt(d[k])}"></span>`).join('');
      html += `<li class="${fora ? 'fora-prazo' : ''} ${pos < 1 ? 'antes' : ''}"><details ${estado.semAbertos?.has(s) ? 'open' : ''} data-sem="${s}">
        <summary><span class="tl-rotulo">${pos >= 1 ? `${pos}º` : '—'} <small>${s}</small></span>
        <span class="tl-barra">${seg}</span>
        <span class="tl-valor">${fmt(d.total)}</span></summary>
        ${doSemestre(s)}
      </details></li>`;
    }
    return `<h3 class="painel-sub">Créditos por semestre </h3><p class="dica tl-dica">Toque num semestre para ver tudo o que cai nele.</p><ol class="linha-tempo">${html}</ol>`;
  }

  // em que semestre o plano termina (créditos e etapas do título).
  function previsao(res) {
    const regras = R();
    const ing = estado.plano.aluno.ingresso;
    const sems = Object.keys(res.porSemestre).sort(E.compararSemestres);
    let acum = 0, fecha = null;
    for (const s of sems) { acum += res.porSemestre[s].total; if (!fecha && acum >= regras.creditosTotais) fecha = s; }
    const etapas = ['defesa', 'volume'].map((k) => estado.plano.requisitos?.[k]?.semestre).filter(Boolean);
    const fim = [fecha, ...etapas].filter(Boolean).sort(E.compararSemestres).pop();
    if (!fim || !ing || estado.modo !== 'plano') return '';
    const pos = E.posicaoNoCurso(ing, fim);
    const pend = res.checks.filter((c) => !c.limite && !c.ok).length;
    const prazo = pos <= regras.duracaoMaxSemestres ? 'dentro do prazo' : `depois do prazo de ${regras.duracaoMaxSemestres} semestres`;
    return `<p class="painel-previsao">${pend ? `Seu plano vai até o <strong>${pos}º semestre (${fim})</strong>, mas ainda falta planejar ${pend === 1 ? '1 requisito' : `${pend} requisitos`}.` : `Pelo plano, você integraliza no <strong>${pos}º semestre (${fim})</strong>, ${prazo}.`}</p>`;
  }

  function detalhesAbertos() {
    return estado.detalhes != null ? estado.detalhes : false;
  }

  // O que falta: cada pendência vira uma frase curta com um botão que leva ao lugar certo.
  function oQueFalta(res) {
    const regras = R();
    const pend = res.checks.filter((c) => !c.limite && !c.ok);
    const itens = [];
    const atual = estado.modo === 'atual';
    const falta = (c) => fmt(Math.max(0, (c.alvo || 0) - (c.atual || 0)));
    const botao = (rot, alvo, grupo) => `<button type="button" class="btn btn-pequeno" data-acao="ir" data-alvo="${alvo}"${grupo ? ` data-grupo="${esc(grupo)}"` : ''}>${rot}</button>`;
    for (const c of pend) {
      if (c.id === 'total') itens.push({ o: 0, t: `Faltam <strong>${falta(c)}</strong> créditos no total`, d: 'Some disciplinas, estágio, seminário ou produções.', b: '' });
      else if (c.id.startsWith('grupo-')) {
        const g = c.id.slice(6);
        itens.push({ o: 1, t: `Faltam <strong>${falta(c)}</strong> créditos no Grupo ${esc(g)}`, d: esc(nomeGrupo(g)), b: botao('Escolher', 'sec-disciplinas', g) });
      } else if (c.id === 'disciplinas') itens.push({ o: 2, t: `Faltam <strong>${falta(c)}</strong> créditos em disciplinas`, d: `Mínimo de ${c.alvo}, sem contar estágio e seminário.`, b: botao('Escolher', 'sec-disciplinas') });
      else if (c.id === 'estagio') itens.push({ o: 3, t: atual ? 'Concluir o estágio de docência' : 'Planejar o estágio de docência', d: c.detalhe ? esc(c.detalhe) : '', b: botao('Planejar', 'sec-estagio') });
      else if (c.id === 'seminario') itens.push({ o: 4, t: atual ? 'Apresentar no Seminário de Andamento' : 'Planejar o Seminário de Andamento', d: c.detalhe ? esc(c.detalhe) : '', b: botao('Planejar', 'sec-seminario') });
      else if (c.id === 'publicacao') itens.push({ o: 5, t: 'Publicação para a defesa', d: 'Artigo Qualis A1 a A4 ou produção tecnológica relevante.', b: botao('Planejar', 'sec-producoes') });
    }
    const etapas = pend.filter((c) => c.id.startsWith('req-'));
    if (etapas.length) {
      itens.push({ o: 6, t: atual ? `${etapas.length} ${etapas.length === 1 ? 'etapa do título ainda não concluída' : 'etapas do título ainda não concluídas'}` : `${etapas.length} ${etapas.length === 1 ? 'etapa do título sem semestre previsto' : 'etapas do título sem semestre previsto'}`,
        d: etapas.map((c) => esc(c.nome.replace(/ aprovada$/, ''))).join(' · '), b: botao('Definir', 'sec-requisitos') });
    }
    if (!itens.length) return '';
    itens.sort((a, b) => a.o - b.o);
    return `<h3 class="painel-sub">${atual ? 'Ainda não concluído' : 'O que falta'}</h3>
      <ol class="falta-lista">${itens.map((i) => `<li><div><span>${i.t}</span>${i.d ? `<small>${i.d}</small>` : ''}</div>${i.b}</li>`).join('')}</ol>`;
  }

  let tempoLeitor;
  function anunciar(texto) {
    clearTimeout(tempoLeitor);
    tempoLeitor = setTimeout(() => {
      const el = document.getElementById('status-leitor');
      if (el && el.textContent !== texto) el.textContent = texto;
    }, 900);
  }

  function renderPainel() {
    const res = estado.resultado;
    const regras = R();
    const total = res.checks.find((c) => c.id === 'total');
    const comp = total.composicao;
    const alvo = regras.creditosTotais;
    const soma = Math.max(alvo, total.atual);
    const barra = Object.keys(COR).map((k) => comp[k] > 0 ? `<span class="${COR[k]}" style="width:${(comp[k] / soma) * 100}%" title="${NOME[k]}: ${fmt(comp[k])}"></span>` : '').join('');
    const legenda = Object.keys(COR).map((k) => `<li><span class="ponto ${COR[k]}"></span>${NOME[k]} <strong>${fmt(comp[k])}</strong></li>`).join('');
    const grupo = (secao) => res.checks.filter((c) => c.secao === secao && c.id !== 'total').map(linhaCheck).join('');
    const limites = grupo('limites');
    const avisos = res.avisos.length ? `<h3 class="painel-sub">Avisos</h3><ul class="avisos">${[...new Set(res.avisos.map((a) => a.texto))].map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : '';
    const p = estado.plano;
    const vazio = !p.disciplinas.length && !p.estagio.length && !p.seminarios.length && !p.producoes.length;
    const etapasPend = res.checks.filter((c) => c.id.startsWith('req-') && !c.ok).length;
    const credPend = res.pendentes - etapasPend;
    const faltaCr = Math.max(0, alvo - total.atual);
    const excedente = total.atual > alvo ? ` <small class="excedente">${fmt(total.atual - alvo)} a mais que o mínimo</small>` : '';

    let status;
    if (vazio && estado.modo === 'plano') {
      status = `<div class="painel-status inicio"><strong>Seu plano está vazio</strong><span>Comece pelas disciplinas. Este painel mostra o que falta a cada passo.</span>
        <button type="button" class="btn btn-pequeno btn-primario" data-acao="ir" data-alvo="sec-disciplinas">Escolher disciplinas</button></div>`;
    } else if (res.concluido) {
      status = '<div class="painel-status ok"><strong>Requisitos atendidos</strong><span>O plano cumpre todas as exigências verificadas.</span></div>';
    } else {
      const titulo = faltaCr > 0 ? `Faltam ${fmt(faltaCr)} créditos` : credPend > 0 ? 'Total atingido, mas falta cumprir requisitos' : 'Créditos completos';
      const partes = [];
      if (credPend > 0) partes.push(`${credPend} ${credPend === 1 ? 'requisito' : 'requisitos'} de créditos`);
      if (etapasPend > 0) partes.push(`${etapasPend} ${etapasPend === 1 ? 'etapa' : 'etapas'} do título`);
      status = `<div class="painel-status ${faltaCr > 0 || credPend > 0 ? 'falta' : 'quase'}"><strong>${titulo}</strong><span>${partes.join(' · ') || 'Veja o que falta abaixo.'}</span></div>`;
    }

    document.getElementById('painel').innerHTML = `
      <div class="painel-cartao">
        <div class="modo" role="radiogroup" aria-label="O que contar no painel">
          <button type="button" role="radio" data-modo="plano" aria-checked="${estado.modo === 'plano'}">Todo o plano</button>
          <button type="button" role="radio" data-modo="atual" aria-checked="${estado.modo === 'atual'}">Só o concluído</button>
        </div>
        <p class="painel-modo">${estado.modo === 'atual' ? 'Contando só disciplinas aprovadas, atividades concluídas e créditos validados.' : 'Contando tudo o que está no plano, inclusive o que ainda vai cursar.'}</p>
        <div class="painel-total">
          <div class="anel-caixa">${anel(total.atual, alvo)}<div class="anel-texto"><strong>${fmt(total.atual)}</strong><span>de ${alvo} créditos</span></div></div>
          ${status}
        </div>
        ${vazio ? '' : previsao(res)}
        <div class="barra-composicao" role="img" aria-label="Composição dos créditos: ${Object.keys(COR).map((k) => `${NOME[k]} ${fmt(comp[k])}`).join(', ')}">${barra}<i class="marca-alvo" style="left:${(alvo / soma) * 100}%"></i></div>
        <ul class="legenda">${legenda}</ul>${excedente}
        ${vazio && estado.modo === 'plano' ? '' : oQueFalta(res)}
        ${avisos}
        ${vazio ? '' : linhaDoTempo(res)}
        <details class="painel-detalhes" ${detalhesAbertos() ? 'open' : ''}>
          <summary>Todos os requisitos e limites</summary>
          <h3 class="painel-sub">Créditos</h3>
          <ul class="checks">${grupo('creditos')}</ul>
          ${limites ? `<h3 class="painel-sub">Limites</h3><ul class="checks">${limites}</ul>` : ''}
          <h3 class="painel-sub">Outros requisitos</h3>
          <ul class="checks">${grupo('outros')}</ul>
        </details>
        <p class="painel-salvar">O plano fica salvo só neste navegador. Baixe o arquivo para guardar uma cópia ou abrir em outro computador.
          <button type="button" class="link-ementa" data-acao="salvar-arquivo">Baixar arquivo</button></p>
      </div>`;

    const barraResumo = document.getElementById('barra-resumo');
    if (barraResumo) {
      barraResumo.hidden = false;
      barraResumo.innerHTML = `<span class="br-num"><strong>${fmt(total.atual)}</strong> de ${alvo} créditos</span>
        <span class="br-pend ${res.concluido ? 'ok' : ''}">${res.concluido ? 'Tudo atendido' : `${res.pendentes} ${res.pendentes === 1 ? 'pendência' : 'pendências'}`}</span>
        <button type="button" class="btn btn-pequeno btn-primario" data-acao="ver-painel">Ver o que falta</button>`;
    }
    anunciar(`${fmt(total.atual)} de ${alvo} créditos. ${res.concluido ? 'Requisitos atendidos.' : `${res.pendentes} ${res.pendentes === 1 ? 'pendência' : 'pendências'}.`}`);
  }

  // ---------- Ações ----------
  // Novos itens entram no último semestre que o aluno escolheu; no começo, no semestre de ingresso.
  function semestrePadrao() {
    const u = estado.ultimoSemestre;
    if (u && E.parseSemestre(u) && (E.posicaoNoCurso(estado.plano.aluno.ingresso, u) ?? 1) >= 1) return u;
    return estado.plano.aluno.ingresso || semestreAtual();
  }

  // Remove itens guardando uma cópia para o botão Desfazer.
  function removerComDesfazer(col, filtro, rotulo) {
    const antes = estado.plano[col];
    const removidos = antes.filter(filtro);
    if (!removidos.length) return;
    estado.plano[col] = antes.filter((x) => !filtro(x));
    avisar(`${rotulo} removida do plano.`, 'info', {
      rotulo: 'Desfazer',
      fazer: () => {
        const atuais = estado.plano[col];
        estado.plano[col] = [...antes.filter((x) => removidos.includes(x) || atuais.includes(x)), ...atuais.filter((x) => !antes.includes(x))];
        salvar();
        render();
        avisar('Item de volta ao plano.', 'ok');
      },
    });
  }

  const NOME_COL = { disciplinas: 'Disciplina', estagio: 'Atividade de estágio', seminarios: 'Edição do seminário', producoes: 'Produção' };

  function irPara(alvo, grupo) {
    if (grupo) { estado.grupoAtivo = grupo; render(); }
    const el = document.getElementById(alvo);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const foco = el.querySelector('h2') || el;
    foco.setAttribute('tabindex', '-1');
    foco.focus({ preventScroll: true });
  }

  function setValor(bind, el) {
    const [col, id, campo] = bind.split(':');
    const valor = el.type === 'checkbox' ? el.checked : el.value;
    if (col === 'aluno') { estado.plano.aluno[campo] = valor; return; }
    if (col === 'requisitos') {
      const r = (estado.plano.requisitos[id] ||= {});
      r[campo] = valor;
      return;
    }
    const item = estado.plano[col]?.find((x) => x.id === id);
    if (!item) return;
    if (col === 'producoes') { setValorProducao(item, campo, el); return; }
    item[campo] = valor;
    if (col === 'seminarios' && campo === 'horas') {
      const hpc = R().seminario.horasPorCredito;
      if (hpc) item.creditos = String(Math.floor((Number(valor) || 0) / hpc));
    }
  }

  // Produções: campos de lista (+campo=valor), aninhados (autoria.x), classe, capítulo e categoria.
  function setValorProducao(item, campo, el) {
    const regras = R();
    const limpar = () => { item.classes = []; item.bonus = []; item.fatores = []; item.criterios = []; item.mesmoAto = []; delete item.horas; delete item.edicao; delete item.tracao; delete item.creditosConselho; if (item.categoria !== 'artigo') item.qualis = ''; };
    if (campo.startsWith('+')) {
      const [k, v] = campo.slice(1).split('=');
      const atual = new Set(item[k] || []);
      if (el.checked) atual.add(v); else atual.delete(v);
      item[k] = [...atual];
      if (k === 'criterios' && el.checked && v !== 'participacao') item.criterios = [...new Set(['participacao', ...item.criterios])]; // ambiguidade A10
      return;
    }
    if (campo.startsWith('mesmoAto=')) { item.mesmoAto = el.checked ? campo.slice(9).split(',') : []; return; }
    if (campo.startsWith('autoria.')) { (item.autoria ||= {})[campo.slice(8)] = el.checked; return; }
    if (campo === 'vinculado') { item.vinculado = el.checked; return; }
    if (campo === 'classe') { item.classes = el.value ? [el.value] : []; return; }
    if (campo === 'cap') {
      const doCap = E.categoriasProducao(regras).find((x) => x.cap.id === el.value);
      item.categoria = doCap?.categorias[0]?.id || '';
      limpar();
      return;
    }
    if (campo === 'categoria') { item.categoria = el.value; limpar(); return; }
    if (campo === 'mesmoItemDe' && !el.value) { delete item.mesmoItemDe; return; }
    item[campo] = el.type === 'checkbox' ? el.checked : el.value;
  }

  function acao(btn) {
    const a = btn.dataset.acao;
    const regras = R();
    const p = estado.plano;
    switch (a) {
      case 'grupo': estado.grupoAtivo = btn.dataset.grupo; break;
      case 'ementa': {
        const k = btn.dataset.chave;
        if (estado.ementas.has(k)) estado.ementas.delete(k); else estado.ementas.add(k);
        render();
        return;
      }
      case 'add-disc': {
        const d = regras.catalogo.find((x) => x.id === btn.dataset.id);
        if (!d) return;
        const sem = semestrePadrao();
        p.disciplinas.push({ id: uid(), catalogoId: d.id, codigo: d.codigo, nome: d.nome, creditos: d.creditos, grupo: d.grupo, semestre: sem, situacao: 'planejada' });
        const pos = E.posicaoNoCurso(p.aluno.ingresso, sem);
        avisar(`${d.nome} entrou em ${sem}${pos >= 1 ? ` (${pos}º semestre)` : ''}. Troque o semestre no plano, se precisar.`);
        break;
      }
      case 'remover-cat':
        removerComDesfazer('disciplinas', (x) => x.catalogoId === btn.dataset.id, 'Disciplina');
        break;
      case 'add-disc-livre':
        p.disciplinas.push({ id: uid(), catalogoId: null, codigo: '', nome: '', creditos: 4, grupo: regras.disciplinas.grupoOutras || 'IV', semestre: semestrePadrao(), situacao: 'planejada' });
        break;
      case 'add-atividade': {
        const col = btn.dataset.col;
        const cfg = col === 'estagio' ? regras.estagio : regras.seminario;
        if (cfg.maxEdicoes && p[col].length >= cfg.maxEdicoes) return;
        p[col].push({ id: uid(), semestre: semestrePadrao(), creditos: String(cfg.min || 1), situacao: 'planejada', descricao: '' });
        break;
      }
      case 'add-producao': {
        const cat = E.categoriasProducao(regras)[0]?.categorias[0];
        const novoId = uid();
        p.producoes.push({ id: novoId, categoria: cat?.id || '', classes: [], titulo: '', descricao: '', semestre: semestrePadrao(), situacao: 'planejada', qualis: '' });
        estado.prodAbertas.add(novoId);
        break;
      }
      case 'prod-abrir': {
        const id = btn.dataset.id;
        if (estado.prodAbertas.has(id)) estado.prodAbertas.delete(id); else estado.prodAbertas.add(id);
        render();
        return;
      }
      case 'revisado': {
        const item = p.producoes.find((x) => x.id === btn.dataset.id);
        if (item) { delete item.migrado; delete item.tipoAntigo; delete item.creditosAntigos; }
        break;
      }
      case 'remover': {
        const col = btn.dataset.col;
        removerComDesfazer(col, (x) => x.id === btn.dataset.id, NOME_COL[col] || 'Item');
        break;
      }
      case 'ir':
        irPara(btn.dataset.alvo, btn.dataset.grupo);
        return;
      case 'ver-painel':
        document.getElementById('painel').scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      case 'alternar-aluno':
        estado.alunoAberto = !estado.alunoAberto;
        armazenamento.gravar(CHAVE_ALUNO_ABERTO, estado.alunoAberto);
        aplicarAlunoAberto();
        return;
      case 'novo-plano':
        if (!window.confirm('Começar um plano em branco? O plano atual será apagado deste navegador. Salve um arquivo antes, se quiser guardá-lo.')) return;
        estado.alunoAberto = true;
        estado.plano = planoVazio();
        estado.plano.aluno.ingresso = semestreAtual();
        estado.ultimoSemestre = null;
        avisar('Novo plano iniciado.');
        break;
      case 'abrir': document.getElementById('arquivo-plano').click(); return;
      case 'salvar-arquivo': window.Exportar.salvarPlano(estado); return;
      case 'csv': window.Exportar.csv(estado); return;
      case 'pdf': window.Exportar.perguntarPdf(estado); return;
      case 'regras': window.EditorRegras.abrir(); return;
      case 'tema': {
        const prox = TEMAS[(TEMAS.indexOf(temaAtual()) + 1) % TEMAS.length];
        armazenamento.gravar(CHAVE_TEMA, prox);
        aplicarTema(prox);
        avisar(`Tema ${NOME_TEMA[prox]}.`);
        return;
      }
      default: return;
    }
    salvar();
    render();
  }

  function ligarEventos() {
    const main = document.getElementById('conteudo');
    main.addEventListener('input', (ev) => {
      const el = ev.target.closest('[data-bind]');
      if (!el || el.tagName === 'SELECT' || el.type === 'checkbox') return;
      setValor(el.dataset.bind, el);
      if (el.dataset.bind.startsWith('seminarios:') && el.dataset.bind.endsWith(':horas')) {
        const alvo = document.querySelector(`[data-bind="${el.dataset.bind.replace(/:horas$/, ':creditos')}"]`);
        const item = estado.plano.seminarios.find((x) => x.id === el.dataset.bind.split(':')[1]);
        if (alvo && item) alvo.value = item.creditos;
      }
      salvar();
      renderParcial();
    });
    main.addEventListener('change', (ev) => {
      const el = ev.target.closest('[data-bind]');
      if (!el) return;
      setValor(el.dataset.bind, el);
      const [colB, , campoB] = el.dataset.bind.split(':');
      if (campoB === 'semestre' && colB !== 'requisitos' && el.value) estado.ultimoSemestre = el.value;
      salvar();
      // Selects e caixas de marcar mudam a estrutura da tela. Campos de texto não:
      // recriar a tela aqui roubaria o foco do campo que o usuário acabou de clicar.
      if (el.tagName === 'SELECT' || el.type === 'checkbox') render();
      else renderParcial();
    });
    document.addEventListener('click', (ev) => {
      // Menus do topo: fecham ao escolher uma opção ou ao clicar fora.
      document.querySelectorAll('details.menu[open]').forEach((m) => {
        if (!m.contains(ev.target) || ev.target.closest('.menu-lista button')) m.open = false;
      });
      const btn = ev.target.closest('[data-acao]');
      if (btn && !btn.disabled) acao(btn);
      const m = ev.target.closest('button[data-modo]');
      if (m) {
        estado.modo = m.dataset.modo;
        armazenamento.gravar(CHAVE_MODO, estado.modo);
        render();
      }
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape') return;
      document.querySelectorAll('details.menu[open]').forEach((m) => { m.open = false; m.querySelector('summary')?.focus(); });
    });
    document.getElementById('painel').addEventListener('toggle', (ev) => {
      if (ev.target.matches('.painel-detalhes')) estado.detalhes = ev.target.open;
      if (ev.target.dataset.sem) { if (ev.target.open) estado.semAbertos.add(ev.target.dataset.sem); else estado.semAbertos.delete(ev.target.dataset.sem); }
    }, true);
    document.getElementById('arquivo-plano').addEventListener('change', async (ev) => {
      const arq = ev.target.files[0];
      ev.target.value = '';
      if (!arq) return;
      try {
        const dados = JSON.parse(await window.Util.lerArquivo(arq));
        const plano = dados.formato === 'planejador-ppges-plano' ? dados.plano : dados.aluno ? dados : null;
        if (!plano) throw new Error('formato');
        const migradas = E.migrarProducoes(plano.producoes, estado.regras).migradas;
        estado.plano = normalizarPlano(plano);
        salvar();
        render();
        avisar(migradas ? `Plano aberto. ${migradas} ${migradas === 1 ? 'produção foi convertida' : 'produções foram convertidas'} para a IN III atualizada; confira em Produções.` : 'Plano aberto.', 'ok');
      } catch {
        avisar('Não consegui ler este arquivo. Use um plano salvo por este app (.json).', 'erro');
      }
    });
  }

  // API para os outros módulos.
  window.App = {
    estado,
    aplicarRegras(regras, personalizadas) {
      definirRegras(regras, personalizadas);
      if (personalizadas) armazenamento.gravar(CHAVE_REGRAS, regras);
      else armazenamento.remover(CHAVE_REGRAS);
      render();
    },
    rotuloSemestre,
  };

  iniciar();
})();
