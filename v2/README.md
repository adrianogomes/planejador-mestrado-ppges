# Planejador do Mestrado · PPGES

> **Ferramenta não oficial.** Pode conter erros e não substitui a conferência das normas do Programa de Pós-Graduação. Leia o [aviso importante](#aviso-importante-isenção-de-responsabilidade).

Aplicação estática para alunos do Mestrado Profissional em Engenharia de Software (PPGES/) montarem o **plano de estudos** e **simularem a integralização** do curso. Funciona no GitHub Pages ou abrindo o `index.html` direto no computador. Não há servidor: os dados ficam no navegador do aluno.

## O que faz

- Disciplinas do catálogo da IN II, agrupadas nos Grupos I a IV, com semestre e situação (planejada, cursando, aprovada, aproveitada, reprovada). Disciplinas fora do catálogo entram como "Outra disciplina".
- Estágio de Docência e Seminário de Andamento com créditos informados pelo aluno. No seminário, as horas certificadas viram créditos (1 a cada 15 h).
- Produções e atividades pela **IN III (12/2026), Anexo I**: cada produção tem uma **categoria** dentro de um **capítulo** (Pesquisa publicada, Artefatos técnicos, Extensão, WPIES, Atividades vinculadas ao PPGES). O valor sai da classe, do Qualis, dos fatores, da base e dos bônus, das horas ou da edição, e há tetos por seção, categoria, teto comum entre categorias, capítulo e no total (12).
- Cartões dos Grupos I e II em laranja enquanto faltam os 4 créditos mínimos e em verde quando o mínimo é atingido.
- Link "ver ementa" em cada disciplina. As ementas ficam no campo `ementa` do catálogo em `data/regras.js` e podem ser editadas na tela Regras.
- Painel com cada requisito em verde ou vermelho, composição dos créditos e créditos por semestre.
- Alternância entre **Plano completo** (tudo o que está planejado) e **Situação atual** (só o que já foi concluído).
- Exportação em **CSV** (abre no Excel, separador `;`) e **PDF** (pela janela de impressão do navegador, opção "Salvar como PDF"). Antes do PDF, o app pergunta o agrupamento: por semestre ou por categoria (Grupos I a IV, Estágio, Seminários e Produções). O PDF traz um resumo em painel logo após a identificação e a situação dos requisitos na última página.
- Salvamento automático no navegador, mais **Salvar arquivo** / **Abrir** (`.json`) para trocar de computador ou enviar ao orientador.
- Tela **Regras** (ícone de engrenagem) com formulários e editor JSON.

## Regras verificadas

| Regra | Fonte |
|---|---|
| 24 créditos no total | Regimento, Art. 19, I; IN II, Seção I |
| Mínimo de 12 créditos em disciplinas (sem estágio e seminário) | Regimento, Art. 12 §1º e Art. 19, I |
| Pelo menos 4 créditos no Grupo I e 4 no Grupo II | IN II, Seção I, 1, i e ii |
| Estágio de Docência: 1 a 4 créditos, com dispensa possível | IN II, Seção I, 1, iv; IN VI, Art. 5º |
| Seminário de Andamento: 1 a 4 créditos, até 4 edições, sem aproveitamento | IN II, Seção I, 1, v; IN IX; IN VI, Art. 4º |
| Produções: até 12 créditos no total; o estágio em docência fica fora desse teto | IN III, Art. 4º; Anexo I, Arts. 7º e 20 |
| Créditos e tetos por capítulo, categoria, seção e item, bônus só com base, maior pontuação por discente | IN III, Anexo I, Arts. 5º a 28 |
| Aproveitamento de disciplinas: até 24 créditos | IN VI, Arts. 2º e 3º |
| Publicação Qualis A1 a A4 ou produção tecnológica relevante | IN IV, item 7, VI |
| Proficiência, qualificação, defesa e entrega do volume | Regimento, Art. 19, III a VI |
| Aviso após o 4º semestre (24 meses) | Regimento, Art. 11 |

### Suposições

1. Créditos acima do mínimo nos Grupos I e II contam para os 4 de "qualquer grupo" e depois para os 10 restantes. Por isso a verificação usa "Grupo I ≥ 4, Grupo II ≥ 4 e disciplinas ≥ 12".
2. As produções seguem a IN III atualizada (12/2026) e o Anexo I. Onde a norma não fecha um ponto (21 casos, como o estágio fora do teto de 12 ou o "Outros" do Qualis internacional), o tratamento adotado está marcado com `ambiguidade` em `data/regras.js`.
3. "4 níveis superiores" (IN IV) foi lido como Qualis A1 a A4.
4. A dispensa de estágio (IN VI, Art. 5º) atende o requisito sem somar créditos. O Regimento (Art. 19, II) pede "no mínimo 1 crédito", então este ponto merece esclarecimento do Conselho.
5. Os créditos que passam de um teto não contam. A ordem é por semestre: as produções mais antigas são contabilizadas primeiro. O total não depende da ordem; ela só decide qual item aparece cortado.
8. Planos salvos com o formato antigo de produções (campo `tipo`) são convertidos ao abrir e marcados para revisão.
6. As ementas são um resumo dos tópicos publicados no site do PPGES, não o texto oficial. Seis disciplinas da IN II não têm ementa no site: Computação em Nuvem, Engenharia de Software Seguro, Laboratório de Análise Crítica, Escrita e Revisão de Artigos, Laboratório de Engenharia de Software Aplicada em Negócios I e II, e Tópicos em Aprendizado Profundo.
7. O catálogo usa um id interno por disciplina, porque a IN II repete o código AL5130. Engenharia de Software Adversarial passou a ter o código AL5175; planos com o id antigo `ES-ADVERSARIAL` abrem normalmente (campo `idsAntigos`).

## Como editar as regras

Todas as regras ficam em **`data/regras.js`**. O conteúdo é um objeto JSON atribuído a `window.REGRAS_PPGES`. Esse formato funciona tanto no GitHub Pages quanto abrindo o arquivo local (um `.json` buscado com `fetch` não funcionaria abrindo pelo computador).

Duas formas de editar:

1. **Pelo app:** clique na engrenagem, ajuste e clique em **Baixar regras.js**. Substitua o arquivo `data/regras.js` do site por ele. Clicar em **Aplicar** só muda as regras no seu navegador (aparece um aviso de "regras personalizadas").
2. **No arquivo:** edite `data/regras.js` em qualquer editor de texto.

### Produções: capítulos, categorias e tetos (IN III, Anexo I)

```json
{
  "tetoGlobal": 12,
  "estagioContaNoTeto": false,
  "capitulos": [
    { "id": "ppges", "nome": "Atividades vinculadas ao PPGES", "teto": 4,
      "tetosCompartilhados": [ { "id": "projeto-experiencia", "categorias": ["projeto", "experiencia"], "teto": 2 } ],
      "categorias": [
        { "id": "mentoria", "nome": "Mentoria acadêmica", "calculo": "classe", "acumulo": "soma", "teto": 1,
          "classes": [ { "id": "mentoria", "nome": "Mentoria de graduação / iniciação científica", "creditos": 1 } ] }
      ] }
  ]
}
```

- `calculo`: `classe` (uma classe, com `porQualis` e `fatores` no artigo), `baseBonus` (maior base até `tetoBase`, bônus até `tetoBonus`), `cumulativo` (classes somam), `horas` (blocos de `horasPorCredito`), `edicao` (critérios por edição), `conselho` (estimativa) ou `externo` (lançado em outro componente).
- `acumulo`: `soma`, `maior` (só o item de maior pontuação conta) ou `curso` (horas e edições).
- Tetos: `secoes[].teto`, `teto` da categoria, `tetosCompartilhados`, `teto` do capítulo e `tetoGlobal`. `null` significa sem teto.
- A hierarquia completa, as 21 ambiguidades e os casos de teste estão na especificação usada nesta versão; os casos ficam em `tests/casos-in3.json`.
- Os ids de categoria e de classe ficam gravados nos planos dos alunos. Evite mudar um id que já está em uso.

## Publicar no GitHub Pages

1. Crie um repositório (público, para usar o Pages gratuito) e envie todos os arquivos desta pasta.
2. Em **Settings → Pages**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. O site fica em `https://<usuario>.github.io/planejador-mestrado-ppges/`.

O arquivo `.nojekyll` evita processamento extra pelo GitHub.

## Usar sem internet

Descompacte e abra `index.html` no navegador.

## Estrutura

```
index.html            página única
css/style.css         visual da tela e do PDF (@media print)
data/regras.js        regras do programa (editável)
js/engine.js          motor de verificação (sem dependência do navegador)
js/app.js             telas e eventos
js/editor-regras.js   tela de regras
js/exportar.js        CSV, PDF e arquivo do plano
js/util.js            utilitários
tests/                testes do motor (node --test)
```

## Testes

Precisa de Node.js 18 ou mais recente:

```
npm test
```

## Aviso importante (isenção de responsabilidade)

Este simulador é uma ferramenta independente de apoio ao planejamento e não é um documento oficial da Universidade nem do Programa de Pós-Graduação. Ele facilita a organização do plano de estudos, mas não substitui a leitura e a conferência das normas do programa (Regimento e Instruções Normativas) nem a análise da Secretaria Acadêmica e do Conselho do Programa de Pós-Graduação, que são as instâncias responsáveis por validar créditos e requisitos. O simulador pode conter erros, falhas, omissões ou regras desatualizadas e é fornecido "no estado em que se encontra", sem garantia de qualquer tipo. O uso é de inteira responsabilidade de quem o utiliza: o autor não se responsabiliza por prejuízos, perdas ou danos de qualquer natureza decorrentes de erros, falhas, indisponibilidade ou do uso das informações geradas por esta aplicação.

O mesmo aviso aparece no rodapé do aplicativo e no fim de cada PDF gerado.
