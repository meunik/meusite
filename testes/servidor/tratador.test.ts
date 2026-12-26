import { mkdtemp, rm } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { RespostaDeSalvar } from '@/tipos/arquivos'
import { criarFotos } from '../../servidor/fotos'
import { criarGuarda } from '../../servidor/guarda'
import { criarTratador } from '../../servidor/tratador'

const JSON_ = { 'Content-Type': 'application/json' }
const pedidos: string[] = []
/** Um Immich de mentira, com uma foto e um vídeo. */
const immich = (async (endereco: string) => {
  const url = new URL(endereco)
  pedidos.push(url.pathname)
  expect(url.searchParams.get('slug')).toBe('fotos')
  if (url.pathname === '/api/shared-links/me') return Response.json({ album: { id: 'alb', albumName: 'Fotos', description: 'Hobby. ' } })
  if (url.pathname === '/api/timeline/buckets') return Response.json([{ timeBucket: '2025-08-01' }])
  if (url.pathname === '/api/timeline/bucket') {
    return Response.json({ id: ['f1', 'v1'], ratio: [1.5, 1], isImage: [true, false], isTrashed: [false, false] })
  }
  return new Response('imagem', { headers: { 'content-type': 'image/webp' } })
}) as unknown as typeof fetch

let pasta: string, servidor: Server, base: string
beforeEach(async () => {
  pasta = await mkdtemp(path.join(os.tmpdir(), 'tratador-'))
  pedidos.length = 0
  const tratar = criarTratador({ guarda: criarGuarda(pasta), fotos: criarFotos(immich) })
  servidor = createServer(async (pedido, resposta) => { if (!(await tratar(pedido, resposta))) resposta.writeHead(299).end() })
  await new Promise<void>((pronto) => { servidor.listen(0, '127.0.0.1', pronto) })
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`
})
afterEach(async () => { servidor.closeAllConnections(); servidor.close(); await rm(pasta, { recursive: true, force: true }) })

const enviar = (method: string, caminho: string, corpo: unknown, headers: Record<string, string> = JSON_) =>
  fetch(base + caminho, { method, headers, body: JSON.stringify(corpo) })

describe('/api/arquivos', () => {
  it('cria com POST, lê com GET, salva com PUT a partir da última versão', async () => {
    const criado = await enviar('POST', '/api/arquivos', { nome: 'meu teste.txt', conteudo: '<b>oi</b>' })
    expect(criado.status).toBe(201)
    const { arquivo: { versao } } = await criado.json() as RespostaDeSalvar
    const lido = await fetch(`${base}/api/arquivos/meu%20teste.txt`)
    expect(lido.headers.get('content-type')).toMatch(/^application\/json/)
    expect(await lido.json()).toMatchObject({ arquivo: { nome: 'meu teste.txt', conteudo: '<b>oi</b>' }, agora: expect.any(Number) })
    expect((await enviar('PUT', '/api/arquivos/meu%20teste.txt', { conteudo: 'x', versao })).status).toBe(200)
    expect((await enviar('PUT', '/api/arquivos/meu%20teste.txt', { conteudo: 'y', versao })).status).toBe(409)
    expect(await (await fetch(`${base}/api/arquivos`)).json()).toMatchObject({ arquivos: [{ nome: 'meu teste.txt', pasta: 'Arquivos' }] })
  })

  it('abrir o endereço de um arquivo que não existe não cria, nem por PUT', async () => {
    expect((await fetch(`${base}/api/arquivos/novo.txt`)).status).toBe(404)
    expect((await enviar('PUT', '/api/arquivos/novo.txt', { conteudo: 'x' })).status).toBe(404)
    expect(await (await fetch(`${base}/api/arquivos`)).json()).toMatchObject({ arquivos: [] })
  })

  it('recusa outro site, formulário, corpo grande, método e endereço errados', async () => {
    const corpo = { nome: 'a.txt', conteudo: '' }
    expect((await enviar('POST', '/api/arquivos', corpo, { ...JSON_, 'Sec-Fetch-Site': 'cross-site' })).status).toBe(403)
    expect((await enviar('POST', '/api/arquivos', corpo, { 'Content-Type': 'text/plain' })).status).toBe(403)
    expect((await enviar('POST', '/api/arquivos', { nome: 'a.txt', conteudo: 'x'.repeat(100_001) })).status).toBe(413)
    expect((await enviar('DELETE', '/api/arquivos', {})).status).toBe(405)
    expect((await enviar('DELETE', '/api/arquivos/a.txt', {}, { ...JSON_, 'Sec-Fetch-Site': 'cross-site' })).status).toBe(403)
    expect((await fetch(`${base}/api/arquivos/%E0%A4%A`)).status).toBe(400)
    expect((await fetch(`${base}/api/outra`)).status).toBe(404)
    expect((await fetch(`${base}/teste.txt/`)).status).toBe(299)
  })

  it('renomeia e exclui, um arquivo ou uma pasta inteira', async () => {
    for (const [nome, naPasta] of [['a.txt', 'Minha pasta'], ['b.txt', 'Minha pasta/Notas'], ['c.txt', 'Outra']]) await enviar('POST', '/api/arquivos', { nome, conteudo: 'x', pasta: naPasta })
    expect(await (await enviar('PATCH', '/api/arquivos/a.txt', { nome: 'z.txt' })).json()).toMatchObject({ arquivo: { nome: 'z.txt', pasta: 'Minha pasta' } })
    expect((await enviar('PATCH', '/api/pastas/Minha%20pasta/Notas', { pasta: 'Minha pasta/Textos' })).status).toBe(200)
    expect((await enviar('DELETE', '/api/arquivos/a.txt', {})).status).toBe(404)
    expect(await (await enviar('DELETE', '/api/pastas/Minha%20pasta', {})).json()).toMatchObject({ quantos: 2 })
    expect(await (await fetch(`${base}/api/arquivos`)).json()).toMatchObject({ arquivos: [{ nome: 'c.txt' }] })
    expect((await enviar('DELETE', '/api/arquivos/c.txt', {})).status).toBe(200)
  })

  it('20 arquivos por hora para cada visitante', async () => {
    const criar = (i: number, ip: string) => enviar('POST', '/api/arquivos', { nome: `${i}.txt`, conteudo: '' }, { ...JSON_, 'CF-Connecting-IP': ip })
    for (let i = 0; i < 20; i++) expect((await criar(i, 'a')).status).toBe(201)
    expect((await criar(20, 'a')).status).toBe(429)
    expect((await criar(20, 'b')).status).toBe(201)
  })
})

describe('/api/ao-vivo', () => {
  /** Lê o canal até ter `quantos` eventos. */
  async function ouvir(quantos: number, aoLigar: () => Promise<unknown>, busca = '') {
    const parar = new AbortController()
    const resposta = await fetch(`${base}/api/ao-vivo${busca}`, { signal: parar.signal })
    const leitor = resposta.body!.pipeThrough(new TextDecoderStream()).getReader()
    const eventos: [string, Record<string, unknown>][] = []
    let sobra = ''
    while (eventos.length < quantos) {
      sobra += (await leitor.read()).value ?? ''
      const blocos = sobra.split('\n\n')
      sobra = blocos.pop()!
      for (const bloco of blocos) {
        const [, nome, dados] = /^event: (.+)\ndata: (.+)$/.exec(bloco) ?? []
        if (!nome) continue
        eventos.push([nome, JSON.parse(dados)])
        if (eventos.length === 1) await aoLigar()
      }
    }
    parar.abort()
    return { resposta, eventos }
  }

  it('manda a lista ao ligar e cada mudança na hora, sem o texto', async () => {
    await enviar('POST', '/api/arquivos', { nome: 'a.txt', conteudo: '' })
    const { resposta, eventos } = await ouvir(4, async () => {
      const { arquivo: { versao } } = await (await enviar('POST', '/api/arquivos', { nome: 'b.txt', conteudo: '', pasta: 'Minha' })).json() as RespostaDeSalvar
      await enviar('PUT', '/api/arquivos/b.txt', { conteudo: 'segredo', versao })
    })
    expect(resposta.headers.get('content-type')).toMatch(/^text\/event-stream/)
    expect(resposta.headers.get('x-accel-buffering')).toBe('no')
    expect(eventos.map(([nome]) => nome)).toEqual(['lista', 'vendo', 'mudou', 'mudou'])
    expect(eventos[0][1]).toMatchObject({ arquivos: [{ nome: 'a.txt' }], agora: expect.any(Number) })
    expect(eventos[3][1]).toMatchObject({ arquivo: { nome: 'b.txt', pasta: 'Minha' } })
    expect(JSON.stringify(eventos)).not.toContain('segredo')
  })

  it('cada página conta o que tem aberto, e todos recebem quantas pessoas são', async () => {
    const [canal, pessoa] = ['c'.repeat(32), 'p'.repeat(32)]
    const { eventos } = await ouvir(3, async () => {
      expect((await enviar('POST', '/api/vendo', { canal, arquivos: ['a.txt'] })).status).toBe(200)
      expect((await enviar('POST', '/api/vendo', { canal: 'x'.repeat(32), arquivos: ['a.txt'] })).status).toBe(404)
    }, `?canal=${canal}&pessoa=${pessoa}`)
    expect(eventos.map(([nome]) => nome)).toEqual(['lista', 'vendo', 'vendo'])
    expect(eventos[2][1]).toEqual({ pessoas: [['a.txt', 1]] })
    expect(JSON.stringify(eventos)).not.toContain(pessoa)
    // A página fechou: o canal dela não existe mais.
    await expect.poll(async () => (await enviar('POST', '/api/vendo', { canal, arquivos: [] })).status).toBe(404)
  })

  it('20 canais por visitante; fechar um abre lugar', async () => {
    const abertos: AbortController[] = []
    const ligar = async () => {
      const parar = new AbortController()
      const { status } = await fetch(`${base}/api/ao-vivo`, { signal: parar.signal })
      if (status === 200) abertos.push(parar)
      return status
    }
    for (let i = 0; i < 20; i++) expect(await ligar()).toBe(200)
    expect(await ligar()).toBe(503)
    abertos[0].abort()
    await expect.poll(ligar).toBe(200)
    abertos.forEach((parar) => parar.abort())
    expect((await enviar('POST', '/api/ao-vivo', {})).status).toBe(405)
  })
})

describe('/api/fotos', () => {
  it('lista só as imagens e guarda a lista', async () => {
    const pedir = async () => (await fetch(`${base}/api/fotos`)).json()
    expect(await pedir()).toEqual({ titulo: 'Fotos', descricao: 'Hobby.', fotos: [{ id: 'f1', proporcao: 1.5, ano: 2025 }] })
    const antes = pedidos.length
    await pedir()
    expect(pedidos).toHaveLength(antes)
  })

  it('entrega as imagens do álbum e nada além delas', async () => {
    const boa = await fetch(`${base}/api/fotos/f1/miniatura`)
    expect([boa.status, boa.headers.get('content-type'), await boa.text()]).toEqual([200, 'image/webp', 'imagem'])
    for (const fora of ['outra/miniatura', 'f1/original', 'f1', '..%2Fusers/previa']) expect((await fetch(`${base}/api/fotos/${fora}`)).status).toBe(404)
    expect(pedidos.filter((caminho) => caminho.startsWith('/api/assets/'))).toEqual(['/api/assets/f1/thumbnail'])
  })
})
