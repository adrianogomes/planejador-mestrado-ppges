// Telas do planejador: estado, renderização e eventos.
(function () {
  'use strict';
  const E = window.PPGES;
  const { esc, uid, armazenamento, avisar, listaSemestres, fmt, semestreAtual } = window.Util;

  const CHAVE_PLANO = 'ppges-planejador:plano:v1';
  const CHAVE_REGRAS = 'ppges-planejador:regras:v1';
  const CHAVE_MODO = 'ppges-planejador:modo';
  const CHAVE_TEMA = 'ppges-planejador:tema';

  // ---------- Tema claro / escuro ----------
  const TEMAS = ['auto', 'claro', 'escuro'];
  const ICONE_TEMA = {
    auto: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16Z" fill="currentColor"/></svg>',
    claro: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    escuro: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/></svg>',
  };
  const NOME_TEMA = { auto: 'automático (segue o sistema)', claro: 'claro', escuro: 'escuro' };
  function aplicarTema(tema) {
    const raiz = document.documentElement;
    if (tema === 'claro') raiz.dataset.theme = 'light';
    else if (tema === 'escuro') raiz.dataset.theme = 'dark';
    else delete raiz.dataset.theme;
    const b = document.getElementById('botao-tema');
    if (b) {
      b.innerHTML = ICONE_TEMA[tema];
      b.title = `Tema: ${NOME_TEMA[tema]}. Clique para trocar.`;
      b.setAttribute('aria-label', b.title);
    }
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
      disciplinas: Array.isArray(p.disciplinas) ? p.disciplinas : [],
      estagio: Array.isArray(p.estagio) ? p.estagio : [],
      seminarios: Array.isArray(p.seminarios) ? p.seminarios : [],
      producoes: Array.isArray(p.producoes) ? p.producoes : [],
      requisitos: p.requisitos && typeof p.requisitos === 'object' ? p.requisitos : {},
    };
  }

  function salvar() {
    if (!armazenamento.gravar(CHAVE_PLANO, estado.plano)) {
      document.body.dataset.semArmazenamento = '1';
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
    else definirRegras(estado.oficiais, false);
    estado.plano = normalizarPlano(armazenamento.ler(CHAVE_PLANO));
    if (!estado.plano.aluno.ingresso) estado.plano.aluno.ingresso = semestreAtual();
    estado.modo = armazenamento.ler(CHAVE_MODO) === 'atual' ? 'atual' : 'plano';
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
    if (it.informado != null && it.contabilizado < it.informado) return `<span class="chip chip-alerta">conta ${fmt(it.contabilizado)} de ${fmt(it.informado)}</span>`;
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
        if (cr >= min) { classe = 'g-ok'; status = `✓ mínimo de ${min} cr atingido`; }
        else { classe = 'g-falta'; status = `faltam ${fmt(min - cr)} cr (mínimo ${min})`; }
      }
      return `<button type="button" role="tab" class="aba-grupo ${classe}" data-acao="grupo" data-grupo="${g.id}" aria-selected="${g.id === estado.grupoAtivo}">
        <strong>Grupo ${esc(g.id)}</strong><small>${esc(g.nome)}</small>
        <span class="aba-contador">${fmt(cr)} cr${n ? ` · ${n} ${n === 1 ? 'disciplina' : 'disciplinas'}` : ''}</span>
        <span class="aba-status">${status}</span></button>`;
    }).join('');

    const lista = regras.catalogo.filter((d) => d.grupo === estado.grupoAtivo).map((d) => {
      const ja = escolhidas.has(d.id);
      return `<li class="catalogo-item ${ja ? 'escolhida' : ''}">
        <span class="cod">${esc(d.codigo || '—')}</span>
        <span class="nome">${esc(d.nome)}${d.observacao ? ` <small class="obs">${esc(d.observacao)}</small>` : ''}
          <span class="sob-nome">${linkEmenta(`cat:${d.id}`, d.id)}</span></span>
        <span class="cr">${fmt(d.creditos)} cr</span>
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
               <span class="chip chip-grupo">Grupo ${esc(d.grupo)}</span> <span class="chip">${fmt(Number(d.creditos) || 0)} cr</span></div>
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
        <h4 class="sem-cab"><span>${esc(s ? rotuloSemestre(s) : 'Sem semestre')}</span><span>${ds.length} ${ds.length === 1 ? 'disciplina' : 'disciplinas'} · ${fmt(cr)} cr</span></h4>
        ${ds.map(linha).join('')}
      </div>`;
    }).join('');
    const totalCr = estado.resultado.totais.disciplinas;

    document.getElementById('disciplinas').innerHTML = `
      <div class="abas-grupos" role="tablist">${abas}</div>
      <ul class="catalogo">${lista}</ul>
      <div class="barra-acoes">
        <button type="button" class="btn btn-pequeno" data-acao="add-disc-livre">+ Outra disciplina</button>
        <span class="dica">Componentes não listados contam no Grupo ${esc(regras.disciplinas.grupoOutras || 'IV')} (IN II, Seção III, 3). Use “Aproveitada” para disciplinas de outros programas ou cursadas como aluno especial.</span>
      </div>
      <div class="plano-disc">
        <div class="plano-disc-cab">
          <h3>Disciplinas no plano</h3>
          <span class="plano-disc-resumo"><strong>${itens.length}</strong> ${itens.length === 1 ? 'disciplina' : 'disciplinas'} · <strong>${fmt(totalCr)}</strong> de ${D.minimoTotal} cr em disciplinas</span>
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
    document.getElementById('dica-est').textContent = `De ${c.min} a ${c.max} créditos.${c.permiteDispensa ? ' Pode haver dispensa por experiência prévia no ensino superior (IN VI, Art. 5º).' : ''}`;
    renderAtividade('estagio', c, 'estagio', !!c.permiteDispensa);
  }

  function renderSeminarios() {
    const c = R().seminario;
    document.getElementById('nome-seminario').textContent = c.nome;
    document.getElementById('dica-sem').textContent = `Apresentar em pelo menos uma edição. De ${c.min} a ${c.max} créditos${c.horasPorCredito ? `, 1 crédito a cada ${c.horasPorCredito} horas certificadas` : ''}. Não pode ser aproveitado de outro programa.`;
    renderAtividade('seminarios', c, 'seminarios', false);
  }

  function descricaoCreditos(t) {
    const c = t.creditos || {};
    if (c.modo === 'fixo') return `${fmt(c.valor)} cr fixo`;
    if (c.modo === 'qualis') return 'créditos pelo Qualis';
    const faixa = c.min != null || c.max != null ? ` (${c.min ?? 0} a ${c.max ?? '∞'})` : '';
    return `créditos editáveis${faixa}`;
  }

  function renderProducoes() {
    const regras = R();
    const P = regras.producao;
    document.getElementById('dica-prod').textContent = `Até ${P.maxCreditos} créditos no total (${P.fonte}). ${P.observacao || ''}`;
    const optsTipo = (sel) => P.grupos.map((g) => `<optgroup label="${esc(g.nome)}${g.maxCreditos != null ? ` · até ${g.maxCreditos} cr` : ''}">${(g.tipos || []).map((t) => `<option value="${esc(t.id)}" ${t.id === sel ? 'selected' : ''}>${esc(t.nome)}</option>`).join('')}</optgroup>`).join('');

    const cards = [...estado.plano.producoes].sort((a, b) => E.compararSemestres(a.semestre, b.semestre)).map((p) => {
      const b = (campo) => `producoes:${p.id}:${campo}`;
      const ref = E.tipoProducao(regras, p.tipo);
      const t = ref?.tipo, g = ref?.grupo;
      const c = t?.creditos || { modo: 'editavel' };
      const valor = E.creditosDaProducao(regras, p);
      const campoCred = c.modo === 'editavel'
        ? `<input type="number" step="1" ${c.min != null ? `min="${c.min}"` : ''} ${c.max != null ? `max="${c.max}"` : ''} data-bind="${b('creditos')}" value="${esc(p.creditos ?? c.padrao ?? '')}">`
        : `<input type="number" value="${valor}" disabled title="${c.modo === 'fixo' ? 'Valor fixo definido nas regras' : 'Definido pelo Qualis'}">`;
      const limites = [
        t?.maxItens != null ? `máx. ${t.maxItens} deste tipo` : '',
        t?.maxCreditos != null ? `tipo até ${t.maxCreditos} cr` : '',
        g?.maxCreditos != null ? `grupo até ${g.maxCreditos} cr` : '',
        t ? descricaoCreditos(t) : '',
      ].filter(Boolean).map((x) => `<span class="chip chip-neutro">${esc(x)}</span>`).join('');
      return `<article class="producao ${estado.resultado.itens[p.id]?.conta ? '' : 'item-inativo'}">
        <div class="producao-topo">
          <label class="campo campo-flex"><span>Tipo</span><select data-bind="${b('tipo')}">${t ? '' : '<option value="">(tipo removido das regras)</option>'}${optsTipo(p.tipo)}</select></label>
          ${g ? `<span class="chip chip-grupo-prod">${esc(g.nome)}</span>` : ''}
          ${chipConta(p.id)}
          <button type="button" class="btn btn-icone btn-fantasma" data-acao="remover" data-col="producoes" data-id="${p.id}" aria-label="Remover produção">✕</button>
        </div>
        <label class="campo"><span>Título</span><input data-bind="${b('titulo')}" value="${esc(p.titulo)}" placeholder="Título do artigo, nome do software, atividade…"></label>
        <label class="campo"><span>Descrição</span><textarea rows="2" data-bind="${b('descricao')}" placeholder="Veículo, coautores, link, registro…">${esc(p.descricao)}</textarea></label>
        <div class="item-campos item-campos-largo">
          ${selectSemestre(b('semestre'), p.semestre)}
          ${selectSituacao(b('situacao'), 'producao', p.situacao)}
          <label class="campo campo-curto"><span>Créditos</span>${campoCred}</label>
          ${t?.qualis ? `<label class="campo campo-curto"><span>Qualis</span><select data-bind="${b('qualis')}"><option value="">—</option>${regras.qualis.niveis.map((q) => `<option ${q === p.qualis ? 'selected' : ''}>${esc(q)}</option>`).join('')}</select></label>` : ''}
          ${t && !t.qualis ? `<label class="check"><input type="checkbox" data-bind="${b('relevante')}" ${p.relevante ? 'checked' : ''}> Relevante para a defesa (aprovada pelo orientador e Conselho)</label>` : ''}
        </div>
        <div class="chips">${limites}</div>
        ${avisosItem(p.id)}
      </article>`;
    }).join('');

    document.getElementById('producoes').innerHTML = `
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
    return `<li class="check-linha ${classe}" title="${esc(c.fonte || '')}">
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
    let html = '';
    for (let i = ini; i <= fim; i++) {
      const s = E.semestreDeIndice(i);
      const d = res.porSemestre[s] || { total: 0 };
      const pos = i - ing.indice + 1;
      const fora = pos > regras.duracaoMaxSemestres;
      const seg = Object.keys(COR).filter((k) => d[k] > 0)
        .map((k) => `<span class="${COR[k]}" style="width:${(d[k] / maxTotal) * 100}%" title="${NOME[k]}: ${fmt(d[k])}"></span>`).join('');
      html += `<li class="${fora ? 'fora-prazo' : ''} ${pos < 1 ? 'antes' : ''}">
        <span class="tl-rotulo">${pos >= 1 ? `${pos}º` : '—'} <small>${s}</small></span>
        <span class="tl-barra">${seg}</span>
        <span class="tl-valor">${fmt(d.total)}</span>
      </li>`;
    }
    return `<h3 class="painel-sub">Créditos por semestre</h3><ol class="linha-tempo">${html}</ol>`;
  }

  function detalhesAbertos() {
    if (estado.detalhes != null) return estado.detalhes;
    return !window.matchMedia || window.matchMedia('(min-width: 1021px)').matches;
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

    document.getElementById('painel').innerHTML = `
      <div class="painel-cartao">
        <p class="painel-modo">${estado.modo === 'atual' ? 'Situação atual · só o que já foi concluído' : 'Plano completo · tudo o que está planejado'}</p>
        <div class="painel-total">
          <div class="anel-caixa">${anel(total.atual, alvo)}<div class="anel-texto"><strong>${fmt(total.atual)}</strong><span>de ${alvo} créditos</span></div></div>
          <div class="painel-status ${res.concluido ? 'ok' : 'falta'}">
            ${res.concluido ? '<strong>Requisitos atendidos</strong><span>O plano cumpre todas as exigências verificadas.</span>'
              : `<strong>${res.pendentes} ${res.pendentes === 1 ? 'requisito pendente' : 'requisitos pendentes'}</strong><span>Veja a lista abaixo.</span>`}
          </div>
        </div>
        <div class="barra-composicao" role="img" aria-label="Composição dos créditos">${barra}<i class="marca-alvo" style="left:${(alvo / soma) * 100}%"></i></div>
        <ul class="legenda">${legenda}</ul>

        <details class="painel-detalhes" ${detalhesAbertos() ? 'open' : ''}>
          <summary>Detalhes dos requisitos</summary>
          <h3 class="painel-sub">Créditos</h3>
          <ul class="checks">${grupo('creditos')}</ul>
          ${limites ? `<h3 class="painel-sub">Limites</h3><ul class="checks">${limites}</ul>` : ''}
          <h3 class="painel-sub">Outros requisitos</h3>
          <ul class="checks">${grupo('outros')}</ul>
          ${avisos}
          ${linhaDoTempo(res)}
        </details>
      </div>`;
  }

  // ---------- Ações ----------
  function semestrePadrao() {
    return estado.plano.aluno.ingresso || semestreAtual();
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
    item[campo] = valor;
    if (col === 'seminarios' && campo === 'horas') {
      const hpc = R().seminario.horasPorCredito;
      if (hpc) item.creditos = String(Math.floor((Number(valor) || 0) / hpc));
    }
    if (col === 'producoes' && campo === 'tipo') {
      const t = E.tipoProducao(R(), valor)?.tipo;
      item.creditos = t?.creditos?.modo === 'editavel' ? t.creditos.padrao ?? '' : '';
      if (!t?.qualis) item.qualis = '';
    }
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
        p.disciplinas.push({ id: uid(), catalogoId: d.id, codigo: d.codigo, nome: d.nome, creditos: d.creditos, grupo: d.grupo, semestre: semestrePadrao(), situacao: 'planejada' });
        avisar(`${d.nome} adicionada.`);
        break;
      }
      case 'remover-cat':
        p.disciplinas = p.disciplinas.filter((x) => x.catalogoId !== btn.dataset.id);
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
        const t = regras.producao.grupos[0]?.tipos?.[0];
        p.producoes.push({ id: uid(), tipo: t?.id || '', titulo: '', descricao: '', semestre: semestrePadrao(), situacao: 'planejada', creditos: t?.creditos?.modo === 'editavel' ? t.creditos.padrao : '', qualis: '' });
        break;
      }
      case 'remover': {
        const col = btn.dataset.col;
        p[col] = p[col].filter((x) => x.id !== btn.dataset.id);
        break;
      }
      case 'novo-plano':
        if (!window.confirm('Começar um plano em branco? O plano atual será apagado deste navegador. Salve um arquivo antes, se quiser guardá-lo.')) return;
        estado.plano = planoVazio();
        estado.plano.aluno.ingresso = semestreAtual();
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
      salvar();
      // Selects e caixas de marcar mudam a estrutura da tela. Campos de texto não:
      // recriar a tela aqui roubaria o foco do campo que o usuário acabou de clicar.
      if (el.tagName === 'SELECT' || el.type === 'checkbox') render();
      else renderParcial();
    });
    document.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-acao]');
      if (btn && !btn.disabled) acao(btn);
      const m = ev.target.closest('button[data-modo]');
      if (m) {
        estado.modo = m.dataset.modo;
        armazenamento.gravar(CHAVE_MODO, estado.modo);
        render();
      }
    });
    document.getElementById('painel').addEventListener('toggle', (ev) => {
      if (ev.target.matches('.painel-detalhes')) estado.detalhes = ev.target.open;
    }, true);
    document.getElementById('arquivo-plano').addEventListener('change', async (ev) => {
      const arq = ev.target.files[0];
      ev.target.value = '';
      if (!arq) return;
      try {
        const dados = JSON.parse(await window.Util.lerArquivo(arq));
        const plano = dados.formato === 'planejador-ppges-plano' ? dados.plano : dados.aluno ? dados : null;
        if (!plano) throw new Error('formato');
        estado.plano = normalizarPlano(plano);
        salvar();
        render();
        avisar('Plano aberto.', 'ok');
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
