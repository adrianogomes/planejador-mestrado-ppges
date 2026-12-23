<div align="center">

<h1>Planejador do Mestrado</h1>

<p><strong>Monte o plano de estudos do mestrado e veja, a cada mudança, quantos créditos faltam e em que semestre você integraliza.</strong></p>

<p>
  <a href="https://adrianogomes.github.io/planejador-mestrado-ppges/"><img alt="Site no GitHub Pages" src="https://img.shields.io/badge/site-no%20ar-2ea44f?style=for-the-badge&logo=githubpages&logoColor=white"></a>
  <a href="#testes"><img alt="146 testes passando" src="https://img.shields.io/badge/testes-146%20passando-brightgreen?style=for-the-badge"></a>
</p>

<p>
  <img alt="HTML5" src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white">
  <img alt="CSS3" src="https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white">
  <img alt="JavaScript sem frameworks" src="https://img.shields.io/badge/JavaScript-sem%20frameworks-F7DF1E?style=flat-square&logo=javascript&logoColor=black">
  <img alt="Node.js 18 ou mais recente para os testes" src="https://img.shields.io/badge/Node.js-18%2B%20(testes)-339933?style=flat-square&logo=nodedotjs&logoColor=white">
  <img alt="node:test" src="https://img.shields.io/badge/node%3Atest-sem%20depend%C3%AAncias-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white">
  <img alt="GitHub Pages" src="https://img.shields.io/badge/GitHub%20Pages-hospedagem-222222?style=flat-square&logo=githubpages&logoColor=white">
  <img alt="Dados só no navegador" src="https://img.shields.io/badge/dados-s%C3%B3%20no%20navegador-0A66C2?style=flat-square">
</p>

<p>
  <a href="https://adrianogomes.github.io/planejador-mestrado-ppges/"><strong>Acessar o site</strong></a> ·
  <a href="https://adrianogomes.github.io/planejador-mestrado-ppges/v1/">Versão 1</a> ·
  <a href="https://adrianogomes.github.io/planejador-mestrado-ppges/v2/">Versão 2</a> ·
  <a href="#como-rodar-localmente">Rodar localmente</a>
</p>

<img alt="Página inicial: escolha entre a versão 1 e a versão 2" src="docs/img/01-inicio.png" width="860">

</div>

> **Ferramenta não oficial.** Pode conter erros e não substitui a conferência das normas do programa de pós-graduação. Leia o [aviso importante](#aviso-importante).

## Sumário

- [Sobre o projeto](#sobre-o-projeto)
- [Duas versões, a mesma conta](#duas-versões-a-mesma-conta)
- [Telas](#telas)
- [Funcionalidades](#funcionalidades)
- [Regras implementadas](#regras-implementadas)
- [Como rodar localmente](#como-rodar-localmente)
- [Testes](#testes)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Branches e publicação](#branches-e-publicação)
- [Privacidade](#privacidade)
- [Aviso importante](#aviso-importante)
- [Autoria](#autoria)

## Sobre o projeto

Aplicação web para alunos de um mestrado profissional em Engenharia de Software montarem o **plano de estudos** e **simularem a integralização dos créditos**: disciplinas, estágio de docência, seminários de andamento, produções que valem créditos e as etapas do título (proficiência, qualificação, defesa e entrega do volume).

O planejador mostra, a cada mudança, quantos créditos o plano soma, o que ainda falta e em que semestre o aluno integraliza. Não há servidor nem cadastro: o plano fica salvo no navegador de quem usa.

## Duas versões, a mesma conta

A página inicial deixa a pessoa escolher a versão. As duas usam as mesmas regras e o mesmo motor de cálculo, então chegam aos mesmos créditos. Muda o jeito de usar.

| | Versão 1 · Formulário por seções | Versão 2 · Quadro por semestre |
|---|---|---|
| **Como se preenche** | Seções para disciplinas, estágio, seminários, produções e etapas do título | Um quadro com uma coluna por semestre; cada item é um cartão |
| **Onde aparece o resultado** | Painel lateral fixo com os requisitos, a composição dos créditos e os créditos por semestre | Resumo no topo com o total, os grupos de disciplinas e a lista "O que falta" |
| **Para quem combina** | Quem prefere preencher tudo de uma vez, seção por seção | Quem pensa o curso semestre a semestre |
| **Primeira visita** | Plano vazio, pronto para preencher | Plano de exemplo, que não é salvo, até a pessoa começar o próprio |
| **Visual** | Tema claro ou escuro (automático) | Modo escuro e paletas de cores (padrão: Névoa Profunda) |
| **Pasta no site** | [`v1/`](https://adrianogomes.github.io/planejador-mestrado-ppges/v1/) | [`v2/`](https://adrianogomes.github.io/planejador-mestrado-ppges/v2/) |

```mermaid
flowchart LR
    A[Página inicial] -->|Versão 1| B[Formulário por seções]
    A -->|Versão 2| C[Quadro por semestre]
    B --> D[(Motor de cálculo<br/>js/engine.js)]
    C --> D
    R[Regras do programa<br/>data/regras.js] --> D
    D --> E[Créditos, pendências<br/>e semestre de integralização]
    E --> F[PDF · CSV · arquivo .json]
    B <--> S[(Armazenamento<br/>do navegador)]
    C <--> S
```

## Telas

As telas abaixo usam um plano fictício, da aluna "Ana Exemplo", sem dados de pessoas reais.

### Versão 1 · Formulário por seções

Dados do aluno, disciplinas por grupo e o painel com a situação dos requisitos ao lado:

![Versão 1: dados do aluno, disciplinas e painel dos requisitos](docs/img/02-v1-plano.png)

Cadastro de uma produção, com capítulo, categoria, classe, Qualis e fatores, e o valor que ela conta no plano:

![Versão 1: edição de uma produção que vale créditos](docs/img/03-v1-producao.png)

### Versão 2 · Quadro por semestre

Resumo dos créditos e a lista do que falta para integralizar:

![Versão 2: resumo dos créditos e o que falta](docs/img/04-v2-resumo.png)

O plano num quadro, com uma coluna por semestre:

![Versão 2: quadro com uma coluna por semestre](docs/img/05-v2-quadro.png)

Janela para adicionar disciplina, estágio, seminário ou produção:

![Versão 2: janela para adicionar uma produção](docs/img/06-v2-adicionar-producao.png)

## Funcionalidades

**Nas duas versões**

- Catálogo de disciplinas por grupo (I a IV), com créditos, código e ementa resumida; disciplinas fora do catálogo ou aproveitadas de outros cursos entram como "Outra disciplina".
- Situação de cada item: planejada, cursando, aprovada, aproveitada ou reprovada.
- Estágio de docência e seminários de andamento em blocos próprios; no seminário, as horas certificadas viram créditos.
- Produções que valem créditos, com capítulo, categoria, classe, Qualis, fatores, base e bônus, e os tetos aplicados automaticamente.
- Duas formas de contar: **todo o plano** (inclui o que ainda será cursado) ou **só o concluído**.
- Lista do que falta, créditos por semestre e aviso quando o plano passa do prazo do curso.
- Exportação em **PDF** (pela janela de impressão do navegador) e **CSV** (abre no Excel, separador `;`).
- **Salvar arquivo** e **Abrir** (`.json`) para trocar de computador ou enviar o plano ao orientador. Os arquivos servem nas duas versões.
- Tela de **regras** com formulário e editor JSON, para ajustar as regras sem mexer no código.

**Só na versão 1**

- Painel lateral sempre visível e seção "Dados do aluno" recolhível.
- PDF agrupado por semestre ou por categoria, com um resumo em painel e a situação dos requisitos.

**Só na versão 2**

- Arrastar itens entre semestres (no computador) e botão **Desfazer**.
- Marcos do curso (proficiência, qualificação, defesa e volume) dentro do próprio quadro.
- Plano de exemplo na primeira visita, para explorar sem preencher nada.

## Regras implementadas

As regras ficam em `data/regras.js` de cada versão, com a fonte de cada uma (artigo do regimento ou da instrução normativa). Em resumo:

| Regra | O que o planejador verifica |
|---|---|
| Total do curso | 24 créditos |
| Disciplinas | Pelo menos 12 créditos, com no mínimo 4 no Grupo I e 4 no Grupo II |
| Estágio de docência | De 1 a 4 créditos, com dispensa possível; fica fora do teto das produções |
| Seminário de andamento | De 1 a 4 créditos, até 4 edições; 15 horas certificadas valem 1 crédito |
| Produções | Até 12 créditos no total, com tetos por capítulo, categoria, seção e item, conforme a instrução normativa de créditos e o seu anexo |
| Aproveitamento | Até 24 créditos de disciplinas cursadas em outros programas |
| Publicação para a defesa | Artigo com o orientador em Qualis A1 a A4, ou produção tecnológica relevante |
| Prazo | Aviso quando o plano passa do 4º semestre (24 meses) |
| Etapas do título | Proficiência, qualificação, defesa e entrega do volume final |

Onde a norma deixa um ponto em aberto, o tratamento adotado está marcado no próprio arquivo de regras (campo `ambiguidade`) e descrito nos READMEs de cada versão, em [`v1/README.md`](v1/README.md) e [`v2/README.md`](v2/README.md). Esses arquivos também explicam como editar as regras.

> Quem valida créditos e requisitos é a secretaria e o conselho do programa. O planejador só organiza o plano e antecipa a conta.

## Como rodar localmente

Não há instalação nem build. Duas opções:

1. **Abrir direto:** baixe o repositório (ou o ZIP) e abra o `index.html` da raiz no navegador. Funciona sem internet.
2. **Servidor local**, se preferir:

   ```bash
   git clone https://github.com/adrianogomes/planejador-mestrado-ppges.git
   cd planejador-mestrado-ppges
   npx serve .        # ou: python3 -m http.server 8000
   ```

   Depois abra o endereço que aparecer no terminal.

As regras ficam em arquivos `.js` (e não `.json`) justamente para funcionar também quando o `index.html` é aberto direto do computador.

## Testes

Os testes cobrem o motor de cálculo das duas versões, incluindo os casos da instrução normativa de créditos (`tests/casos-in3.json`). Precisa de Node.js 18 ou mais recente e não tem dependências:

```bash
npm test
```

Hoje são 146 testes, todos passando.

## Estrutura do projeto

```
index.html                      página inicial (escolha da versão)
v1/                             versão 1 · Formulário por seções
v2/                             versão 2 · Quadro por semestre
  ├─ index.html                 página da versão
  ├─ css/                       visual da tela e do PDF (@media print)
  ├─ data/regras.js             regras do programa (editáveis)
  ├─ js/engine.js               motor de cálculo, sem depender do navegador
  ├─ js/app.js                  telas e eventos
  ├─ js/editor-regras.js        tela de regras
  ├─ js/exportar.js             PDF, CSV e arquivo do plano
  ├─ js/util.js                 utilitários
  └─ tests/                     testes do motor (node --test)
docs/img/                       imagens deste README
versoes.json                    commit de origem de cada pasta v1/ e v2/
scripts/atualizar-versoes.mjs   copia as branches para v1/ e v2/
package.json                    scripts npm (test, atualizar-versoes)
.nojekyll                       evita o processamento do Jekyll no Pages
```

## Branches e publicação

O desenvolvimento de cada versão acontece na sua branch. O `main` guarda a página inicial e uma cópia de cada versão, e é ele que o GitHub Pages publica.

```mermaid
flowchart LR
    V1[prototype/version-1] -->|npm run atualizar-versoes| M[main<br/>v1/ e v2/]
    V2[prototype/version-2] -->|npm run atualizar-versoes| M
    M -->|GitHub Pages| P[Site publicado]
```

| Branch | Papel |
|---|---|
| `main` | Página inicial e as cópias publicadas em `v1/` e `v2/` |
| `prototype/version-1` | Desenvolvimento da versão 1 |
| `prototype/version-2` | Desenvolvimento da versão 2 |
| `backup/main-2026-12-23` | Cópia do `main` anterior à página de escolha de versão |

Para publicar uma versão nova:

```bash
npm run atualizar-versoes   # copia prototype/version-1 → v1/ e prototype/version-2 → v2/
npm test                    # roda os testes das duas versões
git add -A && git commit -m "publica versões atualizadas"
git push
```

O script usa só Node e git (funciona no Windows) e grava em `versoes.json` de qual commit veio cada pasta. Use `--local` para copiar das branches locais em vez das do GitHub. Não edite `v1/` e `v2/` direto no `main`: a próxima atualização apaga essas mudanças.

**GitHub Pages:** em *Settings → Pages*, escolha *Deploy from a branch*, branch `main`, pasta `/ (root)`.

## Privacidade

- Nada é enviado a servidor: o plano fica salvo no armazenamento local do navegador (`localStorage`).
- Limpar os dados do navegador apaga o plano. Para guardar uma cópia, use **Salvar arquivo**.
- O arquivo `.json` fica com quem baixou; o planejador não o envia a lugar nenhum.
- O site não usa cookies de rastreamento nem ferramentas de análise de acesso. A versão 2 baixa a fonte do texto do Google Fonts, sem levar nenhum dado do plano.

## Aviso importante

Este simulador é uma ferramenta independente de apoio ao planejamento e não é um documento oficial da universidade nem do programa de pós-graduação. Ele facilita a organização do plano de estudos, mas não substitui a leitura e a conferência das normas do programa (regimento e instruções normativas) nem a análise da secretaria acadêmica e do conselho do programa, que são as instâncias responsáveis por validar créditos e requisitos. O simulador pode conter erros, falhas, omissões ou regras desatualizadas e é fornecido "no estado em que se encontra", sem garantia de qualquer tipo. O uso é de inteira responsabilidade de quem o utiliza: o autor não se responsabiliza por prejuízos, perdas ou danos de qualquer natureza decorrentes de erros, falhas, indisponibilidade ou do uso das informações geradas por esta aplicação.

O mesmo aviso aparece no rodapé do aplicativo e no fim de cada PDF gerado.

## Autoria

Desenvolvido por **Adriano Gomes**, aluno do mestrado, como ferramenta de apoio aos colegas no planejamento do curso.

Sugestões e correções são bem-vindas pelas [issues](https://github.com/adrianogomes/planejador-mestrado-ppges/issues) do repositório.
