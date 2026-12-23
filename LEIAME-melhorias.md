# Planejador do mestrado · versão 2 (protótipo)

Uma nova interface para o planejador do PPGES, feita do zero em volta de como o aluno pensa: **o plano por semestre e o que falta para integralizar**.

## O que tem de novo

- **Placar no topo**: quantos créditos de 24, com a barra dividida em disciplinas, estágio, seminário e produções, e os mínimos do Grupo I, Grupo II e disciplinas.
- **O que falta**: cada pendência vira uma frase com um botão que leva direto à solução (ex.: "Faltam 4 créditos no Grupo I" abre o catálogo já filtrado no Grupo I). Mostra 4 por vez.
- **Quadro por semestre**: uma coluna por semestre, com créditos de cada um, selo "Agora" e "Fora do prazo". Toque num item para mudar situação ou semestre; no computador dá para arrastar entre colunas.
- **Adicionar num só lugar**: catálogo com busca, filtro por grupo e ementa; estágio, seminário (horas viram créditos) e produções (categoria, classe, Qualis, bônus e tetos da IN III).
- **Marcos do curso**: proficiência, qualificação, defesa e volume, com semestre previsto ou "já concluí". A publicação para a defesa é calculada pelas produções.
- **Exemplo navegável**: quem abre pela primeira vez vê um plano de exemplo (não é salvo) e um botão "Começar o meu plano", que pede só ingresso, quantos semestres e o nome.
- **Desfazer** por 8 segundos em toda mudança, indicador "Salvo neste navegador às 14:32", confirmações dentro da tela (sem `confirm()`).
- **Todo o plano / Só o concluído** continua, com uma frase dizendo o que entra na conta.
- **Salvar ou abrir**: arquivo .json, planilha .csv, resumo em texto para o orientador, impressão/PDF e "colar um plano". Abre arquivos da versão 1.
- Celular primeiro: folhas que sobem de baixo, barra fixa com o total, alvos de toque de 44 px, contraste AA nos temas claro e escuro.
- Botão de claro e escuro no topo (lua ou sol). Abre no modo claro e guarda a escolha no navegador.
- Três paletas de cores: Suave (padrão, clara e neutra), Névoa (azul acinzentada) e Original (a primeira, mais forte). Troque em Mais opções > Cores da página ou na faixa do exemplo. A escolha fica guardada no navegador.

## Ajustes de usabilidade (12/2026)

- Placar diz em que semestre o plano termina e se está no prazo.
- Cada coluna do quadro mostra os créditos acumulados até aquele semestre.
- No cadastro de produção, a categoria escolhida vem explicada em palavras simples.
- Antes de salvar, o formulário mostra quanto a produção vale e quanto conta no plano depois dos tetos, com o teto que corta.
- A pendência de grupo sugere o semestre mais leve e abre o catálogo nele.
- "x cr" virou "x créditos" em toda a tela.

## O que não mudou

- `js/engine.js` e `data/regras.js` são **os mesmos arquivos da versão 1**: as contas são idênticas. Os 13 testes passam (`npm test`).
- O plano fica na mesma chave do navegador (`ppges-planejador:plano:v1`), então quem já usa a v1 no mesmo endereço vê o próprio plano na v2.
- O editor de regras da coordenação ficou de fora da tela do aluno. As regras continuam em `data/regras.js`.

## Arquivos

```
index.html        página única
css/estilo.css    visual (temas claro e escuro, impressão)
js/app.js         telas e eventos da v2
js/engine.js      motor da v1, sem mudança
data/regras.js    regras da v1, sem mudança
tests/            testes do motor (node --test)
```

## Como testar

Descompacte e abra `index.html` no navegador, ou publique a pasta no GitHub Pages como a v1. Não precisa de servidor.

## Limites deste protótipo

- Não foi aberto num navegador de verdade nesta rodada: os fluxos (adicionar, editar, remover e desfazer, marcos, trocar de modo, começar plano, abrir arquivo da v1) foram testados num navegador simulado, sem olhar o visual. Vale abrir no celular e no computador antes de mostrar aos colegas.
- Produções pela IN III (12/2026), Anexo I: formulário por categoria, valor calculado na hora e painel com o uso de cada teto. As demais suposições da v1 continuam (dispensa de estágio, Qualis A1 a A4). Ver o README.
- Nesta versão a página carrega só `data/regras.js`, `js/engine.js` e `js/app.js`; `js/editor-regras.js` e `js/exportar.js` são da v1 e não foram adaptados à IN III.

Ferramenta não oficial: não substitui as normas do programa nem a análise da Secretaria e do Conselho.
