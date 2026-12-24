import { mkdtemp, rm } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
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
afterEach(async () => { servidor.close(); await rm(pasta, { recursive: true, force: true }) })

const enviar = (method: string, caminho: string, corpo: unknown, headers: Record<string, string> = JSON_) =>
  fetch(base + caminho, { method, headers, body: JSON.stringify(corpo) })

describe('/api/arquivos', () => {
  it('cria com POST, lê com GET, salva com a chave', async () => {
    const criado = await enviar('POST', '/api/arquivos', { nome: 'meu teste.txt', conteudo: '<b>oi</b>' })
    expect(criado.status).toBe(201)
    const { chave } = await criado.json() as { chave: string }
    const lido = await fetch(`${base}/api/arquivos/meu%20teste.txt`)
    expect(lido.headers.get('content-type')).toMatch(/^application\/json/)
    expect(await lido.json()).toMatchObject({ arquivo: { nome: 'meu teste.txt', conteudo: '<b>oi</b>' }, agora: expect.any(Number) })
    expect((await enviar('PUT', '/api/arquivos/meu%20teste.txt', { conteudo: 'x', chave })).status).toBe(200)
    expect((await enviar('PUT', '/api/arquivos/meu%20teste.txt', { conteudo: 'x' })).status).toBe(403)
    expect(await (await fetch(`${base}/api/arquivos`)).json()).toMatchObject({ arquivos: [{ nome: 'meu teste.txt' }] })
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
    expect((await enviar('DELETE', '/api/arquivos/a.txt', {})).status).toBe(405)
    expect((await fetch(`${base}/api/arquivos/%E0%A4%A`)).status).toBe(400)
    expect((await fetch(`${base}/api/outra`)).status).toBe(404)
    expect((await fetch(`${base}/teste.txt/`)).status).toBe(299)
  })

  it('20 arquivos por hora para cada visitante', async () => {
    const criar = (i: number, ip: string) => enviar('POST', '/api/arquivos', { nome: `${i}.txt`, conteudo: '' }, { ...JSON_, 'CF-Connecting-IP': ip })
    for (let i = 0; i < 20; i++) expect((await criar(i, 'a')).status).toBe(201)
    expect((await criar(20, 'a')).status).toBe(429)
    expect((await criar(20, 'b')).status).toBe(201)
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
