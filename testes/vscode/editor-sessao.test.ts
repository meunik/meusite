import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { useSessaoStore } from '@/aplicacoes/vscode/editor/sessao'
import { useArquivosStore } from '@/aplicacoes/vscode/stores/arquivos'
import { useEditorStore } from '@/aplicacoes/vscode/stores/editor'
import { useAvisosStore } from '@/stores/avisos'

const CHAVE = 'desktop.vscode.abas'
const REPO = 'Profissional/GitHub/painel.vue'
const DA_API = [{ name: 'painel', html_url: 'https://github.com/meunik/painel', language: 'Vue', stargazers_count: 1, forks_count: 0, updated_at: '2026-01-02T03:04:05Z' }]

const guardar = (caminhos: unknown, ativa: unknown = null) => JSON.stringify({ caminhos, ativa })

/** Uma visita nova. A resposta do GitHub só chega em `responder()` ou `falhar()`. */
function visita(sessao: string | null = null, pedido?: string) {
  const dados = new Map(sessao === null ? [] : [[CHAVE, sessao]])
  vi.stubGlobal('localStorage', { getItem: (k: string) => dados.get(k) ?? null, setItem: (k: string, v: string) => dados.set(k, v) })
  vi.stubGlobal('location', { search: '' })
  const { promise, resolve, reject } = Promise.withResolvers<Response>()
  vi.stubGlobal('fetch', vi.fn(() => promise))
  setActivePinia(createPinia())
  const editor = useEditorStore()
  const store = useSessaoStore()
  store.iniciar(Boolean(pedido))
  store.abrirCaminho(pedido)
  const assentar = async () => { await new Promise((pronto) => setTimeout(pronto, 0)); await nextTick() }
  return {
    editor, store,
    ordem: () => editor.abas.map(({ caminho }) => caminho),
    guardada: () => dados.get(CHAVE) && JSON.parse(dados.get(CHAVE)!),
    responder: () => { resolve(Response.json(DA_API)); return assentar() },
    falhar: () => { reject(new Error('sem rede')); return assentar() }
  }
}

afterEach(() => { vi.unstubAllGlobals() })

describe('abas da última visita', () => {
  it('primeira visita abre as boas-vindas', () => {
    expect(visita().ordem()).toEqual(['boas-vindas'])
  })

  it('voltam na mesma ordem, com a mesma ativa, sem virar recentes', async () => {
    const antes = visita()
    for (const caminho of ['README.md', 'Setup.json', 'package.json']) useArquivosStore().abrirArquivo(caminho)
    antes.editor.fechar('boas-vindas')
    antes.editor.reordenar(['package.json', 'README.md', 'Setup.json'])
    antes.editor.ativar('README.md')
    await nextTick()
    const { ordem, editor } = visita(JSON.stringify(antes.guardada()))
    expect(ordem()).toEqual(['package.json', 'README.md', 'Setup.json'])
    expect(editor.ativa).toBe('README.md')
    expect(editor.recentes).toEqual([])
  })

  it('a que não existe mais é ignorada; a repetida entra uma vez', () => {
    const { ordem, editor } = visita(guardar(['sumiu.ts', 'README.md', 'README.md', 'extensao:qr', '__proto__'], 'sumiu.ts'))
    expect(ordem()).toEqual(['README.md', 'extensao:qr'])
    expect(editor.ativa).toBe('README.md')
  })

  it('quem fechou tudo volta com tudo fechado; quem só tinha o que sumiu volta ao padrão', () => {
    expect(visita(guardar([])).ordem()).toEqual([])
    expect(visita(guardar(['sumiu.ts'])).ordem()).toEqual(['boas-vindas'])
  })

  it.each(['{', '7', '[]', '{"caminhos":"README.md"}', '{"caminhos":[1],"ativa":null}', '{"caminhos":["README.md"]}'])('lixo guardado (%s) abre no padrão', (lixo) => {
    expect(visita(lixo).ordem()).toEqual(['boas-vindas'])
  })
})

describe('repositório guardado', () => {
  const COM_REPO = guardar(['README.md', REPO, 'Setup.json'], REPO)

  it('entra no lugar dele quando a lista chega, e volta a ser a ativa', async () => {
    const { ordem, editor, responder } = visita(COM_REPO)
    expect(ordem()).toEqual(['README.md', 'Setup.json'])
    await responder()
    expect(ordem()).toEqual(['README.md', REPO, 'Setup.json'])
    expect(editor.ativa).toBe(REPO)
  })

  it('não toma o lugar da aba que o visitante escolheu enquanto esperava', async () => {
    const { editor, responder } = visita(COM_REPO)
    editor.ativar('Setup.json')
    await responder()
    expect(editor.ativa).toBe('Setup.json')
  })

  it('com o GitHub fora do ar, continua guardado para a próxima visita', async () => {
    const { editor, guardada, falhar } = visita(COM_REPO)
    await falhar()
    editor.fechar('Setup.json')
    await nextTick()
    expect(guardada().caminhos).toEqual(['README.md', REPO])
  })

  it('fechar todos esquece também o que esperava', async () => {
    const { editor, ordem, guardada, responder } = visita(COM_REPO)
    editor.fecharTodas()
    await responder()
    expect(ordem()).toEqual([])
    expect(guardada()).toEqual({ caminhos: [], ativa: null })
  })
})

describe('arquivo pedido', () => {
  it('abre sem as boas-vindas, com outra caixa e barra a mais', () => {
    expect(visita(null, '/profissional\\curriculo.MD').ordem()).toEqual(['Profissional/Curriculo.md'])
  })

  it('soma-se às abas guardadas e fica ativo', () => {
    const { ordem, editor } = visita(guardar(['README.md'], 'README.md'), 'Setup.json')
    expect(ordem()).toEqual(['README.md', 'Setup.json'])
    expect(editor.ativa).toBe('Setup.json')
  })

  it('repositório espera a lista', async () => {
    const { ordem, store, responder } = visita(null, REPO)
    expect(ordem()).toEqual([])
    expect(store.esperando).toBe(true)
    await responder()
    expect(ordem()).toEqual([REPO])
    expect(store.esperando).toBe(false)
  })

  it('repositório com o GitHub fora do ar avisa e abre o padrão', async () => {
    const { ordem, falhar } = visita(null, REPO)
    await falhar()
    expect(ordem()).toEqual(['boas-vindas'])
    expect(useAvisosStore().avisos.map(({ texto }) => texto)).toEqual(['Não foi possível carregar os repositórios do GitHub.'])
  })

  it('arquivo que não existe avisa e abre o padrão; pasta aparece no Explorador', () => {
    expect(visita(null, '__proto__').ordem()).toEqual(['boas-vindas'])
    expect(useAvisosStore().avisos).toHaveLength(1)
    const { editor } = visita(null, 'src/components')
    expect(editor.painel).toBe('explorador')
    expect(useArquivosStore().abertas.has('src/components')).toBe(true)
    expect(useArquivosStore().selecionado).toBe('src/components')
  })
})
