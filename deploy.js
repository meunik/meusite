#!/usr/bin/env node
// Deploy do site: constrói a imagem Docker aqui, envia por SSH e troca o container no servidor.
// Uso: npm run deploy [-- --no-push]     (--no-push: só constrói a imagem, sem conectar em nada)
//
// Imagem, nome do container e porta vêm do docker-compose.yml; o acesso SSH, do .env.
import { execFile } from 'node:child_process'
import { existsSync, readFileSync, unlinkSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import chalk from 'chalk'
import dotenv from 'dotenv'
import { NodeSSH } from 'node-ssh'
import ora from 'ora'
import prompts from 'prompts'
import { conferirPorta, lerCompose, trocarContainer } from './ferramentas/deploy/container.mjs'

const RAIZ = dirname(fileURLToPath(import.meta.url))
const executar = promisify(execFile)
const docker = (...argumentos) => executar('docker', argumentos, { cwd: RAIZ, maxBuffer: 64 * 1024 * 1024 })

dotenv.config({ path: join(RAIZ, '.env'), quiet: true })

async function etapa(texto, tarefa) {
  const spinner = ora(chalk.yellow(texto)).start()
  try {
    const resultado = await tarefa()
    spinner.succeed(chalk.green(texto))
    return resultado
  } catch (erro) {
    spinner.fail(chalk.red(texto))
    throw erro
  }
}

function cancelar() {
  console.log(chalk.red('\nDeploy cancelado.\n'))
  process.exit(0)
}

/** O que faltar no .env é perguntado na hora. */
async function lerAcesso() {
  const obrigatorio = (valor) => (valor ? true : 'Obrigatório')
  const { SSH_HOST, SSH_USER, SSH_PASSWORD, SSH_PORT } = process.env
  const respostas = await prompts([
    { type: SSH_HOST ? null : 'text', name: 'host', message: 'Host SSH:', validate: obrigatorio },
    { type: SSH_USER ? null : 'text', name: 'username', message: 'Usuário SSH:', validate: obrigatorio },
    { type: SSH_PASSWORD ? null : 'password', name: 'password', message: 'Senha SSH:', validate: obrigatorio }
  ], { onCancel: cancelar })
  return { host: SSH_HOST, username: SSH_USER, password: SSH_PASSWORD, port: Number(SSH_PORT || 22), ...respostas }
}

async function enviar(alvo, acesso) {
  const pacote = `${alvo.imagem.replace(/[^\w.-]/g, '-')}.tar`
  const local = join(RAIZ, pacote)
  const remoto = `/tmp/${pacote}`
  const ssh = new NodeSSH()
  const rodar = (comando) => ssh.execCommand(comando)
  try {
    await etapa(`Conectando em ${acesso.host}`, () => ssh.connect(acesso))
    await etapa(`Conferindo quem usa a porta ${alvo.porta}`, () => conferirPorta(rodar, alvo))
    await etapa('Exportando a imagem', () => docker('save', '-o', local, alvo.imagem))
    await etapa('Enviando a imagem', () => ssh.putFile(local, remoto))
    return await etapa('Trocando o container', () => trocarContainer(rodar, alvo, remoto))
  } finally {
    if (ssh.isConnected()) await rodar(`rm -f ${remoto}`)
    ssh.dispose()
    if (existsSync(local)) unlinkSync(local)
  }
}

async function principal() {
  const alvo = lerCompose(readFileSync(join(RAIZ, 'docker-compose.yml'), 'utf8'))
  console.log(chalk.bold(`\n  meusite · deploy de ${alvo.imagem} na porta ${alvo.porta}\n`))

  if (process.argv.includes('--no-push')) {
    await etapa('Construindo a imagem', () => docker('build', '-t', alvo.imagem, '.'))
    return
  }

  const { confirmado } = await prompts(
    { type: 'confirm', name: 'confirmado', message: 'Publicar em produção (https://marcospaulo.dev)?', initial: true },
    { onCancel: cancelar }
  )
  if (!confirmado) cancelar()

  const acesso = await lerAcesso()
  await etapa('Construindo a imagem', () => docker('build', '-t', alvo.imagem, '.'))
  const voltar = await enviar(alvo, acesso)

  console.log(chalk.green('\n  No ar: https://marcospaulo.dev'))
  if (voltar) console.log(chalk.gray(`  Para voltar à versão anterior, no servidor:\n  ${voltar}`))
  console.log('')
}

principal().catch((erro) => {
  console.error(chalk.red(`\nO deploy falhou: ${erro.stderr || erro.message}\n`))
  process.exit(1)
})
