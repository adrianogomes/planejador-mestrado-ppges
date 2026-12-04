// Editor das regras: formulários para produções, catálogo e limites, além do JSON completo.
(function () {
  'use strict';
  const E = window.PPGES;
  const { esc, baixar, slug, avisar, lerArquivo } = window.Util;

  let rascunho = null;
  let aba = 'producao';
  const dlg = () => document.getElementById('dlg-regras');
  const corpo = () => document.getElementById('regras-corpo');

  // ----- caminho "a.b.0.c" -----
  function obter(obj, caminho) {
    return caminho.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  }
  function definir(obj, caminho, valor) {
    const ks = caminho.split('.');
    let o = obj;
    for (let i = 0; i < ks.length - 1; i++) {
      if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = /^\d+$/.test(ks[i + 1]) ? [] : {};
      o = o[ks[i]];
    }
    o[ks.at(-1)] = valor;
  }

  function converter(el) {
    const t = el.dataset.t || 'str';
    if (t === 'bool') return el.checked;
    if (t === 'num') { const n = Number(el.value.replace(',', '.')); return Number.isFinite(n) ? n : 0; }
    if (t === 'numnull') { if (el.value.trim() === '') return null; const n = Number(el.value.replace(',', '.')); return Number.isFinite(n) ? n : null; }
    return el.value;
  }

  const inp = (caminho, t = 'str', attrs = '') => {
    const v = obter(rascunho, caminho);
    if (t === 'bool') return `<input type="checkbox" data-r="${caminho}" data-t="bool" ${v ? 'checked' : ''} ${attrs}>`;
    const tipo = t === 'num' || t === 'numnull' ? 'number' : 'text';
    return `<input type="${tipo}" data-r="${caminho}" data-t="${t}" value="${esc(v ?? '')}" ${t === 'numnull' ? 'placeholder="∞" title="Em branco = sem limite"' : ''} ${attrs}>`;
  };
  const campo = (rot, html, classe = '') => `<label class="campo ${classe}"><span>${rot}</span>${html}</label>`;

  // ----- abas -----
  function abaProducao() {
    const P = rascunho.producao;
    const grupos = P.grupos.map((g, gi) => {
      const base = `producao.grupos.${gi}`;
      const tipos = (g.tipos || []).map((t, ti) => {
        const tb = `${base}.tipos.${ti}`;
        const m = t.creditos?.modo || 'editavel';
        const tabela = m === 'qualis'
          ? campo('Tabela Qualis (ex.: A1=6; A2=5)', `<input type="text" data-tabela="${tb}.creditos.tabela" value="${esc(Object.entries(t.creditos.tabela || {}).map(([k, v]) => `${k}=${v}`).join('; '))}">`, 'campo-flex') : '';
        return `<tr>
          <td>${inp(`${tb}.nome`, 'str', 'aria-label="Nome do tipo"')}<small class="id-tipo">id: ${inp(`${tb}.id`, 'str', 'aria-label="Id do tipo" class="id-input"')}</small></td>
          <td>${inp(`${tb}.maxItens`, 'numnull', 'aria-label="Máximo de itens" min="0"')}</td>
          <td>${inp(`${tb}.maxCreditos`, 'numnull', 'aria-label="Máximo de créditos do tipo" min="0"')}</td>
          <td><select data-r="${tb}.creditos.modo" aria-label="Modo de créditos">
            ${[['editavel', 'Editável'], ['fixo', 'Fixo'], ['qualis', 'Por Qualis']].map(([v, n]) => `<option value="${v}" ${v === m ? 'selected' : ''}>${n}</option>`).join('')}
          </select></td>
          <td class="cred-cfg">
            ${m === 'fixo' ? campo('Valor', inp(`${tb}.creditos.valor`, 'num', 'min="0"'), 'campo-curto') : ''}
            ${m === 'editavel' ? campo('Padrão', inp(`${tb}.creditos.padrao`, 'numnull', 'min="0"'), 'campo-curto') + campo('Mín.', inp(`${tb}.creditos.min`, 'numnull', 'min="0"'), 'campo-curto') + campo('Máx.', inp(`${tb}.creditos.max`, 'numnull', 'min="0"'), 'campo-curto') : ''}
            ${tabela}
          </td>
          <td class="centro">${inp(`${tb}.qualis`, 'bool', 'aria-label="Pede Qualis"')}</td>
          <td class="centro">${inp(`${tb}.contaPublicacao`, 'bool', 'aria-label="Conta para o requisito de publicação"')}</td>
          <td><button type="button" class="btn btn-icone btn-fantasma" data-regras="rm-tipo" data-g="${gi}" data-t="${ti}" aria-label="Remover tipo">✕</button></td>
        </tr>`;
      }).join('');
      return `<fieldset class="grupo-prod">
        <legend>Grupo de produção</legend>
        <div class="grade grade-4">
          ${campo('Nome do grupo', inp(`${base}.nome`))}
          ${campo('Id', inp(`${base}.id`), 'campo-curto')}
          ${campo('Máx. de créditos do grupo', inp(`${base}.maxCreditos`, 'numnull', 'min="0"'), 'campo-curto')}
          ${campo('Fonte / observação', inp(`${base}.fonte`))}
        </div>
        <div class="tabela-rolagem"><table class="tabela-regras">
          <thead><tr><th>Tipo</th><th>Máx. itens</th><th>Máx. créd.</th><th>Créditos</th><th>Configuração</th><th>Qualis</th><th title="Conta para o requisito de publicação da defesa">Publ.</th><th></th></tr></thead>
          <tbody>${tipos || '<tr><td colspan="8" class="vazio">Sem tipos.</td></tr>'}</tbody>
        </table></div>
        <div class="barra-acoes">
          <button type="button" class="btn btn-pequeno" data-regras="add-tipo" data-g="${gi}">+ Tipo</button>
          <button type="button" class="btn btn-pequeno btn-fantasma" data-regras="rm-grupo" data-g="${gi}">Remover grupo</button>
        </div>
      </fieldset>`;
    }).join('');
    return `
      <p class="dica">Cada produção tem um tipo, e cada tipo pertence a um grupo. Deixe um limite em branco para “sem limite”. Créditos: <b>Editável</b> (o aluno digita, dentro de mín. e máx.), <b>Fixo</b> (sempre o mesmo valor) ou <b>Por Qualis</b> (valor pela classificação do veículo).</p>
      <div class="grade grade-3">
        ${campo('Máximo total de créditos por produção', inp('producao.maxCreditos', 'numnull', 'min="0"'))}
        ${campo('Fonte', inp('producao.fonte'))}
        ${campo('Observação mostrada ao aluno', inp('producao.observacao'))}
      </div>
      ${grupos}
      <div class="barra-acoes"><button type="button" class="btn btn-pequeno" data-regras="add-grupo">+ Grupo de produção</button></div>`;
  }

  function abaCatalogo() {
    const grupos = rascunho.grupos;
    const linhas = rascunho.catalogo.map((d, i) => `<tr>
      <td>${inp(`catalogo.${i}.codigo`, 'str', 'aria-label="Código"')}</td>
      <td>${inp(`catalogo.${i}.nome`, 'str', 'aria-label="Nome"')}</td>
      <td>${inp(`catalogo.${i}.creditos`, 'num', 'aria-label="Créditos" min="0"')}</td>
      <td><select data-r="catalogo.${i}.grupo" aria-label="Grupo">${grupos.map((g) => `<option value="${esc(g.id)}" ${g.id === d.grupo ? 'selected' : ''}>${esc(g.id)}</option>`).join('')}</select></td>
      <td>${inp(`catalogo.${i}.id`, 'str', 'aria-label="Id interno" class="id-input"')}</td>
      <td><textarea class="ementa-input" rows="2" data-r="catalogo.${i}.ementa" aria-label="Ementa">${esc(d.ementa || '')}</textarea></td>
      <td><button type="button" class="btn btn-icone btn-fantasma" data-regras="rm-disc" data-i="${i}" aria-label="Remover disciplina">✕</button></td>
    </tr>`).join('');
    return `
      <p class="dica">O id interno precisa ser único. Ele existe porque a IN II repete o código AL5130 e tem uma disciplina sem código.</p>
      <div class="grade grade-4">${grupos.map((g, i) => campo(`Nome do Grupo ${esc(g.id)}`, inp(`grupos.${i}.nome`))).join('')}</div>
      <div class="tabela-rolagem"><table class="tabela-regras">
        <thead><tr><th>Código</th><th>Nome</th><th>Créd.</th><th>Grupo</th><th>Id interno</th><th>Ementa</th><th></th></tr></thead>
        <tbody>${linhas}</tbody>
      </table></div>
      <div class="barra-acoes"><button type="button" class="btn btn-pequeno" data-regras="add-disc">+ Disciplina</button></div>`;
  }

  function abaLimites() {
    const mins = rascunho.grupos.map((g) => campo(`Mínimo no Grupo ${esc(g.id)}`, `<input type="number" min="0" data-min-grupo="${esc(g.id)}" value="${esc(rascunho.disciplinas.minimosPorGrupo?.[g.id] ?? '')}" placeholder="sem mínimo">`, 'campo-curto')).join('');
    return `
      <h3 class="sub">Geral</h3>
      <div class="grade grade-4">
        ${campo('Total de créditos', inp('creditosTotais', 'num', 'min="1"'))}
        ${campo('Duração máxima (semestres)', inp('duracaoMaxSemestres', 'num', 'min="1"'))}
        ${campo('Versão das regras', inp('versao'))}
        ${campo('Descrição', inp('descricao'))}
      </div>
      <h3 class="sub">Disciplinas</h3>
      <div class="grade grade-4">
        ${campo('Mínimo em disciplinas', inp('disciplinas.minimoTotal', 'num', 'min="0"'))}
        ${mins}
        ${campo('Máximo aproveitado', inp('disciplinas.aproveitamentoMax', 'numnull', 'min="0"'))}
      </div>
      <h3 class="sub">${esc(rascunho.estagio.nome)}</h3>
      <div class="grade grade-4">
        ${campo('Mínimo', inp('estagio.min', 'num', 'min="0"'))}
        ${campo('Máximo', inp('estagio.max', 'num', 'min="0"'))}
        <label class="check">${inp('estagio.permiteDispensa', 'bool')} Permite dispensa</label>
      </div>
      <h3 class="sub">${esc(rascunho.seminario.nome)}</h3>
      <div class="grade grade-4">
        ${campo('Mínimo', inp('seminario.min', 'num', 'min="0"'))}
        ${campo('Máximo', inp('seminario.max', 'num', 'min="0"'))}
        ${campo('Máximo de edições', inp('seminario.maxEdicoes', 'numnull', 'min="0"'))}
        ${campo('Horas por crédito', inp('seminario.horasPorCredito', 'numnull', 'min="0"'))}
      </div>
      <h3 class="sub">Qualis</h3>
      <div class="grade grade-3">
        ${campo('Níveis superiores (contam para a publicação)', `<input type="text" data-lista="qualis.superiores" value="${esc((rascunho.qualis.superiores || []).join(', '))}">`)}
        ${campo('Todos os níveis', `<input type="text" data-lista="qualis.niveis" value="${esc((rascunho.qualis.niveis || []).join(', '))}">`)}
      </div>`;
  }

  function abaJson() {
    return `<p class="dica">Arquivo completo das regras. Edite e clique em “Validar JSON” para trazer as mudanças aos formulários.</p>
      <textarea id="regras-json" class="json" spellcheck="false" rows="22">${esc(JSON.stringify(rascunho, null, 2))}</textarea>
      <div class="barra-acoes"><button type="button" class="btn btn-pequeno" data-regras="ler-json">Validar JSON</button></div>`;
  }

  function render() {
    document.querySelectorAll('#dlg-regras [data-aba]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.aba === aba)));
    const fn = { producao: abaProducao, catalogo: abaCatalogo, limites: abaLimites, json: abaJson }[aba];
    const rolagem = corpo().scrollTop;
    corpo().innerHTML = fn();
    corpo().scrollTop = rolagem;
    mostrarErros();
  }

  function mostrarErros(extra = []) {
    const erros = [...extra, ...E.validarRegras(rascunho)];
    const el = document.getElementById('regras-erros');
    el.innerHTML = erros.length ? `<strong>Corrija antes de aplicar:</strong><ul>${erros.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>` : '';
    return erros;
  }

  function lerJsonDaAba() {
    const ta = document.getElementById('regras-json');
    if (!ta) return true;
    try { rascunho = JSON.parse(ta.value); return true; } catch (e) { mostrarErros([`JSON inválido: ${e.message}`]); return false; }
  }

  function textoRegrasJs() {
    return `// Regras do Planejador do Mestrado PPGES.\n// Edite o objeto abaixo (é JSON válido) ou use a tela "Regras" do app e baixe um novo arquivo.\n// Este formato funciona tanto no GitHub Pages quanto abrindo o index.html direto do computador.\nwindow.REGRAS_PPGES = ${JSON.stringify(rascunho, null, 2)};\n`;
  }

  function extrairRegras(texto) {
    const t = texto.trim();
    if (t.startsWith('{')) return JSON.parse(t);
    return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
  }

  function novoId(base, existentes) {
    let id = slug(base), n = 2;
    while (existentes.includes(id)) id = `${slug(base)}-${n++}`;
    return id;
  }

  function comando(btn) {
    const c = btn.dataset.regras;
    const P = rascunho?.producao;
    switch (c) {
      case 'fechar': dlg().close(); return;
      case 'add-grupo': P.grupos.push({ id: novoId('grupo', P.grupos.map((g) => g.id)), nome: 'Novo grupo', maxCreditos: null, fonte: '', tipos: [] }); break;
      case 'rm-grupo': P.grupos.splice(+btn.dataset.g, 1); break;
      case 'add-tipo': {
        const todos = P.grupos.flatMap((g) => (g.tipos || []).map((t) => t.id));
        (P.grupos[+btn.dataset.g].tipos ||= []).push({ id: novoId('tipo', todos), nome: 'Novo tipo', maxItens: null, maxCreditos: null, creditos: { modo: 'editavel', padrao: 1, min: 1, max: 4 } });
        break;
      }
      case 'rm-tipo': P.grupos[+btn.dataset.g].tipos.splice(+btn.dataset.t, 1); break;
      case 'add-disc': rascunho.catalogo.push({ id: novoId('disciplina', rascunho.catalogo.map((d) => d.id)), codigo: '', nome: '', creditos: 4, grupo: rascunho.grupos.at(-1).id }); break;
      case 'rm-disc': rascunho.catalogo.splice(+btn.dataset.i, 1); break;
      case 'ler-json': if (lerJsonDaAba() && !mostrarErros().length) avisar('JSON válido.', 'ok'); return;
      case 'restaurar':
        if (!window.confirm('Voltar às regras oficiais que vêm com o site? Suas personalizações serão descartadas.')) return;
        window.App.aplicarRegras(structuredClone(window.REGRAS_PPGES), false);
        rascunho = structuredClone(window.REGRAS_PPGES);
        avisar('Regras oficiais restauradas.', 'ok');
        break;
      case 'importar': document.getElementById('arquivo-regras').click(); return;
      case 'baixar-json':
        if (aba === 'json' && !lerJsonDaAba()) return;
        baixar('regras.json', JSON.stringify(rascunho, null, 2), 'application/json'); return;
      case 'baixar-js':
        if (aba === 'json' && !lerJsonDaAba()) return;
        baixar('regras.js', textoRegrasJs(), 'text/javascript'); return;
      case 'aplicar': {
        if (aba === 'json' && !lerJsonDaAba()) return;
        if (mostrarErros().length) return;
        const igual = JSON.stringify(rascunho) === JSON.stringify(window.REGRAS_PPGES);
        window.App.aplicarRegras(structuredClone(rascunho), !igual);
        avisar(igual ? 'Regras oficiais em uso.' : 'Regras aplicadas e salvas neste navegador.', 'ok');
        dlg().close();
        return;
      }
      default: return;
    }
    render();
  }

  function ligar() {
    const d = dlg();
    d.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-regras]');
      if (b) { comando(b); return; }
      const a = ev.target.closest('[data-aba]');
      if (a) {
        if (aba === 'json' && !lerJsonDaAba()) return;
        aba = a.dataset.aba;
        render();
      }
    });
    d.addEventListener('change', (ev) => {
      const el = ev.target;
      if (el.dataset.r) {
        definir(rascunho, el.dataset.r, converter(el));
        if (el.dataset.r.endsWith('.creditos.modo')) {
          const base = el.dataset.r.replace(/\.modo$/, '');
          const c = obter(rascunho, base);
          if (c.modo === 'fixo' && c.valor == null) c.valor = c.padrao ?? 1;
          if (c.modo === 'editavel' && c.padrao == null) c.padrao = c.valor ?? 1;
          if (c.modo === 'qualis' && !c.tabela) c.tabela = Object.fromEntries((rascunho.qualis.superiores || []).map((q, i) => [q, Math.max(1, 4 - i)]));
          render();
          return;
        }
      } else if (el.dataset.minGrupo) {
        const m = (rascunho.disciplinas.minimosPorGrupo ||= {});
        if (el.value.trim() === '') delete m[el.dataset.minGrupo];
        else m[el.dataset.minGrupo] = Number(el.value) || 0;
      } else if (el.dataset.lista) {
        definir(rascunho, el.dataset.lista, el.value.split(',').map((s) => s.trim()).filter(Boolean));
      } else if (el.dataset.tabela) {
        const tab = {};
        for (const par of el.value.split(/[;\n]/)) {
          const [k, v] = par.split('=').map((s) => s && s.trim());
          if (k && v !== undefined && v !== '') tab[k] = Number(v.replace(',', '.')) || 0;
        }
        definir(rascunho, el.dataset.tabela, tab);
      } else return;
      mostrarErros();
    });
    document.getElementById('arquivo-regras').addEventListener('change', async (ev) => {
      const arq = ev.target.files[0];
      ev.target.value = '';
      if (!arq) return;
      try {
        rascunho = extrairRegras(await lerArquivo(arq));
        aba = 'producao';
        render();
        avisar('Regras importadas. Revise e clique em Aplicar.', 'ok');
      } catch {
        avisar('Arquivo de regras inválido.', 'erro');
      }
    });
  }

  function abrir() {
    rascunho = structuredClone(window.App.estado.regras);
    render();
    dlg().showModal();
  }

  window.EditorRegras = { abrir };
  document.addEventListener('DOMContentLoaded', ligar);
  if (document.readyState !== 'loading') ligar();
})();
