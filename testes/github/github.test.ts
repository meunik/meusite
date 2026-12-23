import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useGithubStore } from '@/stores/github'
import type { Repo } from '@/tipos/github'

/** Porte de `esboco/testes/github.test.mjs`: a lista guardada só vale quando confere por inteiro (C-03). */
const CHAVE = 'desktop.github'
const DA_API = [{ name: 'verdadeiro', html_url: 'https://github.com/meunik/verdadeiro', language: 'Vue', stargazers_count: 1, forks_count: 0, updated_at: '2026-01-02T03:04:05Z' }]

interface Visita { guardado?: Record<string, string> | null; responder?: () => Promise<Response>; busca?: string }

/** Uma visita nova. `guardado: null` é o navegador bloqueando o armazenamento. */
function visita({ guardado = {}, responder = async () => Response.json(DA_API), busca = '' }: Visita = {}) {
  const dados = new Map(Object.entries(guardado ?? {}))
  const usar = <T>(fn: () => T) => { if (!guardado) throw new Error('bloqueado'); return fn() }
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => usar(() => dados.get(k) ?? null),
    setItem: (k: string, v: string) => usar(() => dados.set(k, v)),
    removeItem: (k: string) => usar(() => dados.delete(k))
  })
  vi.stubGlobal('location', { search: busca })
  const rede = vi.fn<typeof fetch>(responder)
  vi.stubGlobal('fetch', rede)
  setActivePinia(createPinia())
  const store = useGithubStore()
  const nomes = async () => { await store.buscarRepositorios(); return store.itens.map((r) => r.nome) }
  return { store, dados, rede, nomes }
}

const bom = (extra: Record<string, unknown> = {}) => ({
  nome: 'guardado', descricao: 'um texto', linguagem: 'PHP', extensao: 'php', nomeArquivo: 'guardado.php', url: 'https://github.com/meunik/guardado',
  estrelas: 2, forks: 0, atualizadoEm: '2026-01-02T03:04:05Z', arquivado: false, fork: false, ...extra
}) satisfies Repo
const guarda = (itens: unknown, em: unknown = Date.now()) => JSON.stringify({ em, itens })
const semRede = async () => { throw new Error('sem rede') }

afterEach(() => { vi.unstubAllGlobals() })

describe('lista guardada', () => {
  it('guarda boa é usada, sem ir à rede', async () => {
    const v = visita({ guardado: { [CHAVE]: guarda([bom()]) } })
    expect(await v.nomes()).toEqual(['guardado'])
    expect(v.rede).not.toHaveBeenCalled()
  })

  it('o que a busca grava é aceito na visita seguinte', async () => {
    const primeira = visita()
    expect(await primeira.nomes()).toEqual(['verdadeiro'])
    const segunda = visita({ guardado: Object.fromEntries(primeira.dados) })
    expect(await segunda.nomes()).toEqual(['verdadeiro'])
    expect(segunda.rede).not.toHaveBeenCalled()
  })

  it('a chave só é lida do localStorage: window.name plantado é ignorado', async () => {
    for (const item of [bom(), bom({ nome: 'falso', nomeArquivo: 'falso.php', url: 'https://example.com/falso' })]) {
      const plantado = JSON.stringify({ [CHAVE]: guarda([item]), 'esboco.github': guarda([item]) })
      for (const guardado of [{}, null]) {
        const pagina = { name: plantado }
        vi.stubGlobal('window', pagina)
        vi.stubGlobal('name', plantado)
        expect(await visita({ guardado }).nomes()).toEqual(['verdadeiro'])
        expect(pagina.name).toBe(plantado)
        const caida = visita({ guardado, responder: semRede })
        expect(await caida.nomes()).toEqual([])
        expect(caida.store.estado).toBe('erro')
      }
    }
  })

  it('sem localStorage, a lista vale na memória da visita', async () => {
    const v = visita({ guardado: null })
    await v.nomes()
    expect(await v.nomes()).toEqual(['verdadeiro'])
    expect(v.rede).toHaveBeenCalledTimes(1)
  })

  const grande = 'a'.repeat(101)
  it.each<[string, unknown]>([
    ['link externo', bom({ url: 'https://example.com/guardado' })],
    ['outro usuário', bom({ url: 'https://github.com/outro/guardado' })],
    ['domínio parecido', bom({ url: 'https://github.com.example.com/meunik/guardado' })],
    ['usuário no endereço', bom({ url: 'https://github.com@example.com/meunik/guardado' })],
    ['javascript:', bom({ url: 'javascript:alert(1)' })],
    ['http sem s', bom({ url: 'http://github.com/meunik/guardado' })],
    ['endereço de outro repositório', bom({ url: 'https://github.com/meunik/outro' })],
    ['sobe de pasta', bom({ nome: '..', nomeArquivo: '...php', url: 'https://github.com/meunik/..' })],
    ['nome com marcação', bom({ nome: 'a](https://example.com)', nomeArquivo: 'a](https://example.com).php', url: 'https://github.com/meunik/a](https://example.com)' })],
    ['nome que não é texto', bom({ nome: { a: 1 } })],
    ['nome enorme', bom({ nome: grande, nomeArquivo: `${grande}.php`, url: `https://github.com/meunik/${grande}` })],
    ['descrição enorme', bom({ descricao: 'a'.repeat(2001) })],
    ['descrição que não é texto', bom({ descricao: ['x'] })],
    ['linguagem que não é texto', bom({ linguagem: 7 })],
    ['extensão trocada', bom({ extensao: 'exe', nomeArquivo: 'guardado.exe' })],
    ['nome de arquivo trocado', bom({ nomeArquivo: 'outro.php' })],
    ['estrelas em texto', bom({ estrelas: '9999' })],
    ['estrelas negativas', bom({ estrelas: -1 })],
    ['data inválida', bom({ atualizadoEm: 'ontem' })],
    ['fork em texto', bom({ fork: 'sim' })],
    ['campo a mais', bom({ pagina: 'https://example.com' })],
    ['campo a menos', bom({ forks: undefined })],
    ['item nulo', null], ['item texto', 'guardado'], ['item lista', []]
  ])('guarda adulterada cai inteira: %s', async (_motivo, ruim) => {
    const v = visita({ guardado: { [CHAVE]: guarda([bom(), ruim]) } })
    expect(await v.nomes()).toEqual(['verdadeiro'])
    expect(v.rede).toHaveBeenCalledTimes(1)
    expect(v.dados.get(CHAVE)).not.toContain('"guardado"')
  })

  it.each([
    ['texto que não é JSON', '{'], ['null', 'null'], ['lista solta', '[]'], ['sem data', JSON.stringify({ itens: [bom()] })],
    ['data em texto', guarda([bom()], String(Date.now()))], ['vencida', guarda([bom()], Date.now() - 11 * 60 * 1000)],
    ['do futuro', guarda([bom()], Date.now() + 60_000)], ['itens que não são lista', guarda({ length: 1 })],
    ['itens demais', guarda(Array.from({ length: 101 }, () => bom()))], ['texto enorme', ' '.repeat(500_001) + guarda([bom()])]
  ])('guarda sem forma válida: %s', async (_motivo, json) => {
    const v = visita({ guardado: { [CHAVE]: json }, responder: semRede })
    expect(await v.nomes()).toEqual([])
    expect(v.dados.has(CHAVE)).toBe(false)
    expect(await visita({ guardado: { [CHAVE]: json } }).nomes()).toEqual(['verdadeiro'])
  })
})

describe('busca', () => {
  it('dois pedidos juntos viram um, e o estado passa por carregando', async () => {
    const v = visita()
    const juntos = Promise.all([v.store.buscarRepositorios(), v.store.buscarRepositorios()])
    expect(v.store.estado).toBe('carregando')
    await juntos
    expect(v.store.estado).toBe('ok')
    expect(v.rede).toHaveBeenCalledTimes(1)
    expect(v.rede.mock.calls[0][0]).toBe('https://api.github.com/users/meunik/repos?sort=updated&per_page=100')
    expect(v.store.itens[0]).toMatchObject({ nomeArquivo: 'verdadeiro.vue', descricao: '', fork: false })
  })

  it('403 vira erro sem rejeitar, e a tentativa seguinte pode dar certo', async () => {
    const respostas = [new Response('{}', { status: 403 }), Response.json(DA_API)]
    const v = visita({ responder: async () => respostas.shift()! })
    expect(await v.nomes()).toEqual([])
    expect(v.store.erro).toBe('O GitHub respondeu 403')
    expect(await v.nomes()).toEqual(['verdadeiro'])
  })

  it('tira privados e itens fora do esperado', async () => {
    const v = visita({ responder: async () => Response.json([...DA_API, { ...DA_API[0], private: true }, { ...DA_API[0], html_url: 'javascript:alert(1)' }, null, 7]) })
    expect(await v.nomes()).toEqual(['verdadeiro'])
    expect(await visita({ responder: async () => Response.json({ message: 'x' }) }).nomes()).toEqual([])
  })

  it('?github=falha simula a queda sem ir à rede', async () => {
    const v = visita({ busca: '?github=falha' })
    await v.store.buscarRepositorios()
    expect(v.store.estado).toBe('erro')
    expect(await v.store.buscarReadme('x')).toEqual({ ok: false, markdown: '' })
    expect(v.rede).not.toHaveBeenCalled()
  })
})

describe('README', () => {
  it('pede o texto puro uma vez só', async () => {
    const v = visita({ responder: async () => new Response('# Oi') })
    expect(await v.store.buscarReadme('alfa')).toEqual({ ok: true, markdown: '# Oi' })
    await v.store.buscarReadme('alfa')
    expect(v.rede).toHaveBeenCalledTimes(1)
    expect(v.rede.mock.calls[0]).toEqual(['https://api.github.com/repos/meunik/alfa/readme', expect.objectContaining({ headers: { Accept: 'application/vnd.github.raw' } })])
  })

  it('404 é definitivo; outra falha tenta de novo', async () => {
    const ausente = visita({ responder: async () => new Response('', { status: 404 }) })
    for (let i = 0; i < 2; i++) expect(await ausente.store.buscarReadme('alfa')).toEqual({ ok: false, markdown: '', ausente: true })
    expect(ausente.rede).toHaveBeenCalledTimes(1)
    const caida = visita({ responder: semRede })
    for (let i = 0; i < 2; i++) expect((await caida.store.buscarReadme('alfa')).ok).toBe(false)
    expect(caida.rede).toHaveBeenCalledTimes(2)
  })

  it('nome estranho não vai à rede', async () => {
    const v = visita()
    for (const nome of ['..', '', 'a/b', '__proto__/x', 'a?b']) expect((await v.store.buscarReadme(nome)).ok).toBe(false)
    expect(v.rede).not.toHaveBeenCalled()
  })
})
