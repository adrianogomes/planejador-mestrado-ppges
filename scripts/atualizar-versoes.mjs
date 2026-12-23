#!/usr/bin/env node
// Copia as versões publicadas a partir das branches para as pastas v1/ e v2/.
//
// Uso (na raiz do repositório):  npm run atualizar-versoes
// Depois confira com `npm test`, faça o commit e envie para o main.
//
// Só usa Node e git, então funciona igual no Windows, Linux e Mac.
// Por padrão lê as branches do GitHub (origin). Para usar as branches locais:
//   node scripts/atualizar-versoes.mjs --local

import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const local = process.argv.includes('--local');

const VERSOES = [
  { pasta: 'v1', branch: 'prototype/version-1' },
  { pasta: 'v2', branch: 'prototype/version-2' },
];
// Arquivos da raiz da branch que não fazem sentido dentro da subpasta.
const IGNORAR = new Set(['.gitignore', '.nojekyll']);

const git = (args, opts = {}) => execFileSync('git', args, { cwd: raiz, maxBuffer: 64 * 1024 * 1024, ...opts });

if (!local) {
  console.log('Buscando as branches no GitHub...');
  git(['fetch', 'origin', ...VERSOES.map((v) => `+refs/heads/${v.branch}:refs/remotes/origin/${v.branch}`)], { stdio: 'inherit' });
}

const registro = {};
for (const { pasta, branch } of VERSOES) {
  const ref = local ? branch : `origin/${branch}`;
  const commit = git(['rev-parse', ref], { encoding: 'utf8' }).trim();
  const data = git(['show', '-s', '--format=%cI', commit], { encoding: 'utf8' }).trim();
  const arquivos = git(['ls-tree', '-r', '-z', '--name-only', commit], { encoding: 'utf8' })
    .split('\0')
    .filter((f) => f && !IGNORAR.has(f));

  const destino = join(raiz, pasta);
  if (existsSync(destino)) rmSync(destino, { recursive: true, force: true });
  for (const f of arquivos) {
    const conteudo = git(['show', `${commit}:${f}`]); // Buffer: preserva arquivos binários
    const alvo = join(destino, f);
    mkdirSync(dirname(alvo), { recursive: true });
    writeFileSync(alvo, conteudo);
  }
  registro[pasta] = { branch, commit, data };
  console.log(`${pasta}/ ← ${branch} @ ${commit.slice(0, 7)} (${arquivos.length} arquivos)`);
}

writeFileSync(join(raiz, 'versoes.json'), JSON.stringify(registro, null, 2) + '\n');
console.log('Pronto. Rode `npm test`, confira e faça o commit (o versoes.json diz de qual commit veio cada pasta).');
