// Funções utilitárias compartilhadas pelas telas.
(function () {
  'use strict';

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const slug = (s) => String(s || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';

  const armazenamento = {
    ler(chave) {
      try { const v = localStorage.getItem(chave); return v ? JSON.parse(v) : null; } catch { return null; }
    },
    gravar(chave, valor) {
      try { localStorage.setItem(chave, JSON.stringify(valor)); return true; } catch { return false; }
    },
    remover(chave) {
      try { localStorage.removeItem(chave); } catch { /* sem armazenamento */ }
    },
  };

  function baixar(nome, conteudo, tipo) {
    const blob = new Blob([conteudo], { type: tipo });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function lerArquivo(arquivo) {
    return new Promise((ok, erro) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result));
      r.onerror = () => erro(r.error);
      r.readAsText(arquivo, 'utf-8');
    });
  }

  let tempoToast;
  // Aviso rápido. Com `acao` ({ rotulo, fazer }), mostra um botão (ex.: Desfazer) e fica mais tempo na tela.
  function avisar(texto, tipo = 'info', acao = null) {
    const el = document.getElementById('aviso-rapido');
    if (!el) return;
    const txt = document.getElementById('aviso-texto');
    const btn = document.getElementById('aviso-acao');
    if (txt) txt.textContent = texto; else el.textContent = texto;
    if (btn) {
      btn.hidden = !acao;
      btn.textContent = acao ? acao.rotulo : '';
      btn.onclick = acao ? () => { el.classList.remove('visivel'); acao.fazer(); } : null;
    }
    el.dataset.tipo = tipo;
    el.classList.toggle('com-acao', !!acao);
    el.classList.add('visivel');
    clearTimeout(tempoToast);
    tempoToast = setTimeout(() => el.classList.remove('visivel'), acao ? 7000 : 3200);
  }

  function semestreAtual(data = new Date()) {
    return `${data.getFullYear()}/${data.getMonth() < 6 ? 1 : 2}`;
  }

  // Lista de semestres para os seletores, a partir do ingresso.
  function listaSemestres(ingresso, extras = []) {
    const E = window.PPGES;
    const base = E.parseSemestre(ingresso) || E.parseSemestre(semestreAtual());
    const set = new Set();
    for (let i = base.indice - 4; i <= base.indice + 6; i++) set.add(E.semestreDeIndice(i));
    for (const s of extras) if (E.parseSemestre(s)) set.add(s);
    return [...set].sort(E.compararSemestres);
  }

  const fmt = (n) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10).replace('.', ','));

  const dataHoje = () => new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });

  const AVISO_LEGAL = 'Este simulador é uma ferramenta independente de apoio ao planejamento e não é um documento oficial da Universidade nem do Programa de Pós-Graduação. Ele facilita a organização do plano de estudos, mas não substitui a leitura e a conferência das normas do programa (Regimento e Instruções Normativas) nem a análise da Secretaria Acadêmica e do Conselho do Programa de Pós-Graduação, que são as instâncias responsáveis por validar créditos e requisitos. O simulador pode conter erros, falhas, omissões ou regras desatualizadas e é fornecido "no estado em que se encontra", sem garantia de qualquer tipo. O uso é de inteira responsabilidade de quem o utiliza: o autor não se responsabiliza por prejuízos, perdas ou danos de qualquer natureza decorrentes de erros, falhas, indisponibilidade ou do uso das informações geradas por esta aplicação.';

  window.Util = { AVISO_LEGAL, esc, uid, slug, armazenamento, baixar, lerArquivo, avisar, semestreAtual, listaSemestres, fmt, dataHoje };
})();
