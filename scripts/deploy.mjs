#!/usr/bin/env node
/**
 * Deploy do monorepo por SSH: builda as imagens, exporta, envia, sobe no servidor
 * com docker/compose.prod.yml.
 *
 * Uso:
 *   node scripts/deploy.mjs [--api] [--web] [--no-build] [--no-push]
 *   (sem --api/--web = ambos)
 *
 * Variáveis (raiz .env): SSH_HOST, SSH_PORT, SSH_USER, SSH_PASSWORD ou
 *   SSH_PRIVATE_KEY_PATH, REMOTE_DEPLOY_DIR, API_IMAGE, WEB_IMAGE, IMAGE_TAG.
 *
 * Os scripts antigos (um por app, com SFTP e mais opções) estão em
 * scripts/legacy/ para referência.
 */
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import os from 'node:os';
import dotenv from 'dotenv';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: join(raiz, '.env') });

const args = new Set(process.argv.slice(2));
const fazerApi = args.has('--api') || (!args.has('--api') && !args.has('--web'));
const fazerWeb = args.has('--web') || (!args.has('--api') && !args.has('--web'));
const build = !args.has('--no-build');
const push = !args.has('--no-push');

const {
  SSH_HOST, SSH_PORT = '22', SSH_USER, SSH_PASSWORD, SSH_PRIVATE_KEY_PATH,
  REMOTE_DEPLOY_DIR,
  API_IMAGE = 'vscode-server', WEB_IMAGE = 'meusite', IMAGE_TAG = 'latest',
  VITE_API_URL = 'https://api.marcospaulo.dev/api',
} = process.env;

function sh(cmd, opts = {}) {
  console.log(`$ ${cmd}`);
  execSync(cmd, { stdio: 'inherit', cwd: raiz, ...opts });
}

function sshBase() {
  if (!SSH_HOST || !SSH_USER) {
    console.error('Defina SSH_HOST e SSH_USER no .env da raiz.');
    process.exit(1);
  }
  if (SSH_PRIVATE_KEY_PATH) {
    const key = SSH_PRIVATE_KEY_PATH.replace('~', os.homedir());
    return `ssh -i "${key}" -p ${SSH_PORT} ${SSH_USER}@${SSH_HOST}`;
  }
  if (SSH_PASSWORD) {
    return `sshpass -p "${SSH_PASSWORD}" ssh -p ${SSH_PORT} ${SSH_USER}@${SSH_HOST}`;
  }
  console.error('Defina SSH_PRIVATE_KEY_PATH (recomendado) ou SSH_PASSWORD no .env.');
  process.exit(1);
}

const alvos = [];
if (fazerApi) alvos.push({ nome: 'api', imagem: `${API_IMAGE}:${IMAGE_TAG}`, dockerfile: 'docker/api.Dockerfile', buildArgs: '' });
if (fazerWeb) alvos.push({ nome: 'web', imagem: `${WEB_IMAGE}:${IMAGE_TAG}`, dockerfile: 'docker/web.Dockerfile', buildArgs: `--build-arg VITE_API_URL=${VITE_API_URL}` });

if (build) {
  for (const t of alvos) {
    sh(`docker build ${t.buildArgs} -f ${t.dockerfile} -t ${t.imagem} .`);
  }
}

if (!push) {
  console.log('--no-push: imagens buildadas localmente, nada enviado.');
  process.exit(0);
}

const ssh = sshBase();
const scp = ssh.replace('ssh', 'scp').replace(`${SSH_USER}@${SSH_HOST}`, '');

for (const t of alvos) {
  const tar = `${t.nome}-${IMAGE_TAG}.tar`;
  sh(`docker save ${t.imagem} -o ${tar}`);
  sh(`${scp} -P ${SSH_PORT} ${tar} ${SSH_USER}@${SSH_HOST}:${REMOTE_DEPLOY_DIR}/${tar}`);
  sh(`${ssh} "cd ${REMOTE_DEPLOY_DIR} && docker load -i ${tar} && rm ${tar}"`);
}

// compose.prod.yml + .env
const composeLocal = join(raiz, 'docker', 'compose.prod.yml');
const envLocal = join(raiz, '.env');
sh(`${scp} -P ${SSH_PORT} "${composeLocal}" ${SSH_USER}@${SSH_HOST}:${REMOTE_DEPLOY_DIR}/compose.prod.yml`);
if (existsSync(envLocal)) {
  sh(`${scp} -P ${SSH_PORT} "${envLocal}" ${SSH_USER}@${SSH_HOST}:${REMOTE_DEPLOY_DIR}/.env`);
}
sh(`${ssh} "cd ${REMOTE_DEPLOY_DIR} && docker compose -f compose.prod.yml up -d"`);

console.log('Deploy concluído.');
