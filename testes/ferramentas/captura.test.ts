// Abre o Chrome de verdade: fica fora do `npm run test` de todo dia. Para rodar:
//   CAPTURA_TESTES=1 npx vitest run testes/ferramentas/captura   (Git Bash)
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const AQUI = path.dirname(fileURLToPath(import.meta.url))
const FERRAMENTA = path.resolve(AQUI, '../../ferramentas/captura.mjs')
const PASSOS = path.join(AQUI, 'amostras/passos.mjs')

let servidor: Server
let endereco = ''
let pasta = ''

beforeAll(async () => {
  servidor = createServer((_pedido, resposta) => {
    resposta.setHeader('Content-Type', 'text/html; charset=utf-8')
    resposta.end(fs.readFileSync(path.join(AQUI, 'amostras/pagina.html')))
  })
  await new Promise<void>((resolve) => servidor.listen(0, '127.0.0.1', resolve))
  endereco = `--endereco=http://127.0.0.1:${(servidor.address() as AddressInfo).port}`
  pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'desktop-teste-captura-'))
})
afterAll(() => {
  servidor?.close()
  if (pasta) fs.rmSync(pasta, { recursive: true, force: true })
})

/** "PID do pai, PID" de cada Chrome aberto com um perfil temporário da ferramenta. */
const listarChromes = () => new Promise<string[]>((resolve) => {
  const consulta = "Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | Where-Object CommandLine -match 'desktop-captura-' | ForEach-Object { \"$($_.ParentProcessId) $($_.ProcessId)\" }"
  execFile('powershell', ['-NoProfile', '-Command', consulta], (_erro, saida) => resolve(saida.split(/\r?\n/).filter(Boolean)))
})

async function capturar(parametros: string, saida: string, ...extras: string[]) {
  const arquivo = path.join(pasta, saida)
  let pid: number | undefined
  const { codigo, texto } = await new Promise<{ codigo: number; texto: string }>((resolve) => {
    pid = execFile(process.execPath, [FERRAMENTA, parametros, arquivo, ...extras], (erro, stdout) => {
      resolve({ codigo: erro ? Number(erro.code) : 0, texto: stdout })
    }).pid
  })
  const relatorio = JSON.parse(texto)
  expect(Object.keys(relatorio).at(-1)).toBe('encerrado')
  expect(relatorio.encerrado).toBe(true)
  // Outros agentes podem estar capturando agora: só contam os filhos desta captura.
  expect((await listarChromes()).filter((linha) => linha.startsWith(`${pid} `))).toEqual([])
  return { codigo, relatorio, arquivo }
}

const tamanhoDoPng = (arquivo: string) => {
  const bytes = fs.readFileSync(arquivo)
  return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)]
}

describe.skipIf(!process.env.CAPTURA_TESTES)('captura', { timeout: 60_000 }, () => {
  it('PNG no tamanho exato, com rapido=1 e bloqueio=0', async () => {
    const { codigo, relatorio, arquivo } = await capturar('abrir=setup', 'a.png', '390', '844', endereco, '--so=macos', '--avaliar=location.search')
    expect(codigo).toBe(0)
    expect(relatorio).toMatchObject({ saida: arquivo, largura: 390, altura: 844, pronto: true, erros: [], avaliar: '?abrir=setup&so=macos&rapido=1&bloqueio=0' })
    expect(tamanhoDoPng(arquivo)).toEqual([390, 844])
  })

  it('não repete o que os parâmetros dizem, e com --animado não acrescenta nada', async () => {
    const busca = async (parametros: string, ...extras: string[]) =>
      (await capturar(parametros, 'b.html', endereco, '--avaliar=location.search', ...extras)).relatorio.avaliar
    expect(await busca('bloqueio=1')).toBe('?bloqueio=1&rapido=1')
    expect(await busca('abrir=vscode', '--animado')).toBe('?abrir=vscode')
  })

  it('PDF e DOM final', async () => {
    const pdf = await capturar('', 'c.pdf', endereco)
    expect(fs.readFileSync(pdf.arquivo).subarray(0, 5).toString()).toBe('%PDF-')
    const html = await capturar('', 'c.html', endereco)
    expect(fs.readFileSync(html.arquivo, 'utf8')).toMatch(/^<!DOCTYPE html>\n<html lang="pt-BR" data-ocupado="0" data-pronto="1">/)
  })

  it('--passos: digita com acento, arrasta com mouse e com toque, clica', async () => {
    const { relatorio } = await capturar('', 'd.png', '900', '600', endereco, `--passos=${PASSOS}`)
    expect(relatorio.falha).toBeUndefined()
    expect(relatorio.passos).toEqual({
      valor: 'Olá, ação é útil 😀',
      selecao: ' 😀',
      registro: ['mouse solto por mouse em 300,180', 'dedo solto por touch em 500,300', 'click', 'click', 'dblclick', 'contextmenu', 'click'],
    })
    expect(relatorio.capturas).toEqual([path.join(pasta, 'passos-meio.png')])
  })

  it('códigos de saída: 2 com erro da página, 1 com falha, e nada sobra', async () => {
    expect((await capturar('erro=1', 'e.png', endereco, '--falhar-com-erros')).codigo).toBe(2)
    const travada = await capturar('trava=1', 'f.png', endereco, '--prazo=4000')
    expect(travada.codigo).toBe(1)
    expect(travada.relatorio).toMatchObject({ saida: null, falha: 'Tempo esgotado: passou de 4 s.' })
    expect(fs.existsSync(travada.arquivo)).toBe(false)
    expect((await capturar('', 'g.png', endereco, '--passos=nao-existe.mjs')).codigo).toBe(1)
  })

  it('duas ao mesmo tempo, cada uma com o seu Vite, em portas diferentes e nunca na 5180', async () => {
    const duas = await Promise.all([capturar('', 'h.png'), capturar('', 'i.png')])
    const portas = duas.map(({ relatorio }) => Number(new URL(relatorio.endereco).port))
    expect(duas.map(({ codigo }) => codigo)).toEqual([0, 0])
    expect(portas[0]).not.toBe(portas[1])
    for (const porta of portas) expect(porta).toBeGreaterThan(5180)
  })
})
