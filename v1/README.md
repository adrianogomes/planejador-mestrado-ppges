# Planejador do Mestrado · PPGES

> **Ferramenta não oficial.** Pode conter erros e não substitui a conferência das normas do Programa de Pós-Graduação. Leia o [aviso importante](#aviso-importante-isenção-de-responsabilidade).

Aplicação estática para alunos do Mestrado Profissional em Engenharia de Software (PPGES/) montarem o **plano de estudos** e **simularem a integralização** do curso. Funciona no GitHub Pages ou abrindo o `index.html` direto no computador. Não há servidor: os dados ficam no navegador do aluno.

## O que faz

- Disciplinas do catálogo da IN II, agrupadas nos Grupos I a IV, com semestre e situação (planejada, cursando, aprovada, aproveitada, reprovada). Disciplinas fora do catálogo entram como "Outra disciplina".
- Estágio de Docência e Seminário de Andamento com créditos informados pelo aluno. No seminário, as horas certificadas viram créditos (1 a cada 15 h).
- Produções e atividades que valem créditos pela **IN III atualizada (Anexo I)**: cada produção tem um **capítulo** e uma **categoria** (ex.: Artefatos técnicos › Software). Os créditos são calculados pela classe, pelos fatores, pela base e pelos bônus marcados, e passam pelos tetos de seção, categoria, teto compartilhado, capítulo e global (12).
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
| Produções: até 12 créditos no curso; o estágio em docência fica fora desse teto | IN III, Art. 4º; Anexo I, Arts. 7º e 20 |
| Artigo: tabela por abrangência e Qualis, tetos por seção (regional 4, nacional 8, internacional 12), fatores 0,5 e 1,5 | Anexo I, Art. 8º |
| Base e bônus por item (software, base de dados, protocolo, produto); só a maior por discente | Anexo I, Arts. 5º, 11 a 13 e 16 |
| Extensão por blocos de 15 h (até 4), WPIES por edição (até 5), Atividades vinculadas ao PPGES (até 4) | Anexo I, Arts. 18, 19 e 21 a 28 |
| Aproveitamento de disciplinas: até 24 créditos | IN VI, Arts. 2º e 3º |
| Publicação Qualis A1 a A4 ou produção tecnológica relevante | IN IV, item 7, VI |
| Proficiência, qualificação, defesa e entrega do volume | Regimento, Art. 19, III a VI |
| Aviso após o 4º semestre (24 meses) | Regimento, Art. 11 |

### Suposições

1. Créditos acima do mínimo nos Grupos I e II contam para os 4 de "qualquer grupo" e depois para os 10 restantes. Por isso a verificação usa "Grupo I ≥ 4, Grupo II ≥ 4 e disciplinas ≥ 12".
2. Os pontos que a IN III atualizada não fecha (21 ao todo) seguem o tratamento padrão da especificação: por exemplo, "Outros" na classe internacional inclui A5 em diante, Qualis B e C; produção depois do 4º semestre conta com aviso; o percentual entre coautores discentes vale antes dos tetos. Planos salvos com as regras antigas (tipos de produção) são convertidos ao abrir e cada produção convertida pede revisão.
3. "4 níveis superiores" (IN IV) foi lido como Qualis A1 a A4.
4. A dispensa de estágio (IN VI, Art. 5º) atende o requisito sem somar créditos. O Regimento (Art. 19, II) pede "no mínimo 1 crédito", então este ponto merece esclarecimento do Conselho.
5. Os créditos que passam de um limite não contam. A ordem é por semestre: as produções mais antigas são contabilizadas primeiro.
6. As ementas são um resumo dos tópicos publicados no site do PPGES, não o texto oficial. Seis disciplinas da IN II não têm ementa no site: Computação em Nuvem, Engenharia de Software Seguro, Laboratório de Análise Crítica, Escrita e Revisão de Artigos, Laboratório de Engenharia de Software Aplicada em Negócios I e II, e Tópicos em Aprendizado Profundo.
7. O catálogo usa um id interno por disciplina, porque a IN II repete o código AL5130. Engenharia de Software Adversarial passou a ter o código AL5175 (antes sem código); planos com o id antigo `ES-ADVERSARIAL` continuam abrindo.

## Como editar as regras

Todas as regras ficam em **`data/regras.js`**. O conteúdo é um objeto JSON atribuído a `window.REGRAS_PPGES`. Esse formato funciona tanto no GitHub Pages quanto abrindo o arquivo local (um `.json` buscado com `fetch` não funcionaria abrindo pelo computador).

Duas formas de editar:

1. **Pelo app:** clique na engrenagem, ajuste e clique em **Baixar regras.js**. Substitua o arquivo `data/regras.js` do site por ele. Clicar em **Aplicar** só muda as regras no seu navegador (aparece um aviso de "regras personalizadas").
2. **No arquivo:** edite `data/regras.js` em qualquer editor de texto.

### Produções: capítulos, categorias e tetos (IN III)

```json
{
  "tetoGlobal": 12,
  "estagioContaNoTeto": false,
  "capitulos": [
    { "id": "artefatos", "nome": "Artefatos técnicos", "teto": null, "categorias": [
      { "id": "software", "nome": "Software / aplicativo / componente",
        "calculo": "baseBonus", "acumulo": "maior", "tetoBase": 2, "tetoBonus": 4,
        "base":  [ { "id": "registro", "nome": "Registro de software", "creditos": 2 } ],
        "bonus": [ { "id": "adocao", "nome": "Adoção por organização externa", "creditos": 2 } ] }
    ] }
  ]
}
```

- Tetos em cascata: `tetoGlobal` › `capitulos[].teto` › `capitulos[].tetosCompartilhados[]` › `categorias[].teto` › `categorias[].secoes[].teto` › no item `tetoBase`, `tetoBonus` e `tetoPorItem`. `null` significa sem teto.
- `calculo`: `classe` (valor da classe, ou por Qualis com `porQualis` e `outros`), `baseBonus`, `cumulativo`, `horas`, `edicao`, `conselho` ou `externo` (estágio, lançado no componente próprio).
- `acumulo`: `soma` (itens distintos somam), `maior` (só a maior pontuação no curso) ou `curso` (horas e edições).
- `estagioContaNoTeto: true` faz os créditos de estágio consumirem o teto global.
- Os ids de categoria, classe e bônus ficam gravados nos planos. Evite mudá-los.
- A tela Regras edita nomes, créditos e tetos; para criar ou remover categorias, use a aba JSON.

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
