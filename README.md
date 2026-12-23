# Planejador do Mestrado · PPGES

> **Ferramenta não oficial.** Pode conter erros e não substitui a conferência das normas do Programa de Pós-Graduação. Leia o [aviso importante](#aviso-importante-isenção-de-responsabilidade).

Aplicação estática para alunos do Mestrado Profissional em Engenharia de Software (PPGES) montarem o **plano de estudos** e **simularem a integralização** dos créditos. Não há servidor: os dados ficam no navegador do aluno.

O `main` publica **duas versões** do planejador. A página inicial pergunta qual delas a pessoa quer usar e leva até ela:

| Pasta | Versão | Jeito de usar | Vem da branch |
|---|---|---|---|
| `v1/` | Versão 1 | Formulário por seções, com o painel dos requisitos ao lado | `prototype/version-1` |
| `v2/` | Versão 2 | Créditos no topo e plano num quadro por semestre | `prototype/version-2` |

As duas seguem as mesmas regras do mestrado. A documentação de cada uma (regras, como editar, estrutura) está em `v1/README.md` e `v2/README.md`.

## Endereços no GitHub Pages

Com o Pages publicando a branch `main`, pasta `/ (root)`:

- Página inicial: `https://<usuario>.github.io/planejador-mestrado-ppges/`
- Versão 1: `https://<usuario>.github.io/planejador-mestrado-ppges/v1/`
- Versão 2: `https://<usuario>.github.io/planejador-mestrado-ppges/v2/`

O arquivo `.nojekyll` evita processamento extra pelo GitHub. Sem internet, basta abrir o `index.html` da raiz no navegador.

## Atualizar as versões publicadas

O trabalho de cada versão continua na sua branch. As pastas `v1/` e `v2/` são cópias, trazidas para o `main` quando você decide publicar:

```
npm run atualizar-versoes   # copia prototype/version-1 → v1/ e prototype/version-2 → v2/
npm test                    # roda os testes das duas versões
git add -A && git commit -m "publica versões atualizadas"
```

O script usa só Node e git (funciona no Windows) e grava em `versoes.json` de qual commit veio cada pasta. Não edite `v1/` e `v2/` direto no `main`: a próxima atualização apaga essas mudanças.

## Estrutura

```
index.html                      página inicial (escolha da versão)
v1/                             cópia da branch prototype/version-1
v2/                             cópia da branch prototype/version-2
versoes.json                    commit de origem de cada pasta
scripts/atualizar-versoes.mjs   copia as branches para as pastas
```

## Backup

O `main` anterior a esta mudança (só a versão 1 na raiz) está guardado na branch `backup/main-2026-12-23`.

## Aviso importante (isenção de responsabilidade)

Este simulador é uma ferramenta independente de apoio ao planejamento e não é um documento oficial da Universidade nem do Programa de Pós-Graduação. Ele facilita a organização do plano de estudos, mas não substitui a leitura e a conferência das normas do programa (Regimento e Instruções Normativas) nem a análise da Secretaria Acadêmica e do Conselho do Programa de Pós-Graduação, que são as instâncias responsáveis por validar créditos e requisitos. O simulador pode conter erros, falhas, omissões ou regras desatualizadas e é fornecido "no estado em que se encontra", sem garantia de qualquer tipo. O uso é de inteira responsabilidade de quem o utiliza: o autor não se responsabiliza por prejuízos, perdas ou danos de qualquer natureza decorrentes de erros, falhas, indisponibilidade ou do uso das informações geradas por esta aplicação.

O mesmo aviso aparece no rodapé do aplicativo e no fim de cada PDF gerado.
