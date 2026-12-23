import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const FERRAMENTA = path.join(RAIZ, 'ferramentas/atualizar-dados.mjs')
const real = (nome: string) => fs.readFileSync(path.join(RAIZ, 'src/dados/json', `${nome}.json`), 'utf8')

let servidor: Server
let api = ''
let pasta = ''
let pedidos: string[] = []
let respostas: Record<string, { codigo?: number; corpo: string }> = {}

beforeAll(async () => {
  servidor = createServer((pedido, resposta) => {
    pedidos.push(`${pedido.method} ${pedido.url} ${pedido.headers.authorization ?? pedido.headers.cookie ?? 'sem credencial'}`)
    const { codigo = 200, corpo } = respostas[pedido.url ?? ''] ?? { codigo: 404, corpo: '{}' }
    resposta.writeHead(codigo, codigo === 302 ? { location: '/api/setup' } : {}).end(corpo)
  })
  await new Promise<void>((resolve) => servidor.listen(0, '127.0.0.1', resolve))
  api = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/api`
  pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'desktop-dados-'))
})
afterAll(() => {
  servidor.close()
  fs.rmSync(pasta, { recursive: true, force: true })
})
beforeEach(() => {
  pedidos = []
  respostas = { '/api/curriculo': { corpo: real('curriculo') }, '/api/setup': { corpo: real('setup') }, '/api/servers': { corpo: real('aplicacoes') } }
})

const atualizar = (saida: string, extras: string[] = []) => new Promise<{ codigo: number; texto: string }>((resolve) => {
  execFile(process.execPath, [FERRAMENTA, `--api=${api}`, `--saida=${path.join(pasta, saida)}`, ...extras], (erro, stdout, stderr) => {
    resolve({ codigo: erro ? Number(erro.code) : 0, texto: stdout + stderr })
  })
})
const ler = (saida: string, nome: string) => fs.readFileSync(path.join(pasta, saida, `${nome}.json`), 'utf8')

describe('atualizar-dados', () => {
  it('grava os três arquivos e o origem.json com a soma certa, só com GET e sem credencial', async () => {
    expect((await atualizar('boa')).codigo).toBe(0)
    expect(fs.readdirSync(path.join(pasta, 'boa')).sort()).toEqual(['aplicacoes.json', 'curriculo.json', 'origem.json', 'setup.json'])
    const origem = JSON.parse(ler('boa', 'origem'))
    expect(origem.api).toBe(api)
    for (const nome of ['curriculo', 'setup', 'aplicacoes']) {
      expect(ler('boa', nome)).toBe(real(nome))
      expect(origem.sha256[nome]).toBe(createHash('sha256').update(JSON.stringify(JSON.parse(ler('boa', nome)))).digest('hex'))
    }
    expect(pedidos.sort()).toEqual(['curriculo', 'servers', 'setup'].map((rota) => `GET /api/${rota} sem credencial`))
  })

  it('sem mudança não toca em nada; com mudança mostra o campo', async () => {
    await atualizar('muda')
    const antes = ler('muda', 'origem')
    expect((await atualizar('muda')).texto).toContain('Nada mudou')
    expect(ler('muda', 'origem')).toBe(antes)

    const curriculo = JSON.parse(real('curriculo'))
    const cargo = curriculo.informacoesPessoais.cargo
    curriculo.informacoesPessoais.cargo = 'Cargo de teste'
    respostas['/api/curriculo'] = { corpo: JSON.stringify(curriculo) }
    const { codigo, texto } = await atualizar('muda')
    expect(codigo).toBe(0)
    expect(texto).toContain(`curriculo.informacoesPessoais.cargo: "${cargo}" -> "Cargo de teste"`)
    expect(ler('muda', 'curriculo')).toContain('Cargo de teste')
  })

  it.each([
    ['erro 500', { codigo: 500, corpo: '{}' }],
    ['HTML no lugar de JSON', { corpo: '<html></html>' }],
    ['lista vazia', { corpo: '[]' }],
    ['objeto de erro com código 200', { corpo: '{"erro":"falhou"}' }],
    ['campo com tipo errado', { corpo: JSON.stringify([{ id: 1, nome: 'x', url: 'https://x', icone: 'x.png' }]) }],
    ['redirecionamento', { codigo: 302, corpo: '' }],
  ])('%s: não grava nada e sai com 1', async (_nome, resposta) => {
    await atualizar('ruim')
    const antes = fs.readdirSync(path.join(pasta, 'ruim')).map((nome) => [nome, fs.readFileSync(path.join(pasta, 'ruim', nome), 'utf8')])
    const curriculo = JSON.parse(real('curriculo'))
    curriculo.informacoesPessoais.cargo = 'Não pode entrar'
    respostas['/api/curriculo'] = { corpo: JSON.stringify(curriculo) }
    respostas['/api/servers'] = resposta
    const { codigo, texto } = await atualizar('ruim')
    expect(codigo).toBe(1)
    expect(texto).toContain('Nada foi gravado')
    expect(fs.readdirSync(path.join(pasta, 'ruim')).map((nome) => [nome, fs.readFileSync(path.join(pasta, 'ruim', nome), 'utf8')])).toEqual(antes)
  })

  it('recusa opção desconhecida e endereço com senha', async () => {
    expect((await atualizar('x', ['--forca=1'])).codigo).toBe(1)
    expect((await atualizar('x', ['--api=http://a:b@127.0.0.1/api'])).codigo).toBe(1)
    expect(pedidos).toEqual([])
  })
})
