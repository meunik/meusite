import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { abaDaAplicacao, abaDoArquivo, abaFixa } from '@/aplicacoes/vscode/editor/abas'
import { intercalar } from '@/aplicacoes/vscode/editor/intercalar'
import { nomeDaLinguagem } from '@/aplicacoes/vscode/editor/linguagens'
import { maximoDoPainel } from '@/aplicacoes/vscode/moldura/usePainel'
import { useEditorStore } from '@/aplicacoes/vscode/stores/editor'
import { DADOS } from '@/dados'
import type { Aba } from '@/aplicacoes/vscode/tipos'

const aba = (caminho: string, editor: Aba['editor'] = 'texto'): Aba => ({ caminho, titulo: caminho, icone: 'lucide:x', editor })

let guardado: Map<string, string>
beforeEach(() => {
  guardado = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (chave: string) => guardado.get(chave) ?? null,
    setItem: (chave: string, valor: string) => guardado.set(chave, valor)
  })
  setActivePinia(createPinia())
})
afterEach(() => { vi.unstubAllGlobals() })

function comAbas(...caminhos: string[]) {
  const store = useEditorStore()
  caminhos.forEach((caminho) => store.abrir(aba(caminho)))
  return { store, ordem: () => store.abas.map(({ caminho }) => caminho) }
}

describe('useEditorStore', () => {
  it('abrir de novo só ativa', () => {
    const { store, ordem } = comAbas('a', 'b', 'a')
    expect(ordem()).toEqual(['a', 'b'])
    expect(store.ativa).toBe('a')
  })

  it('fechar a ativa passa para a da direita; a última, para a da esquerda; a única, para nenhuma', () => {
    const { store } = comAbas('a', 'b', 'c')
    store.ativar('b')
    store.fechar('b')
    expect(store.ativa).toBe('c')
    store.fechar('c')
    expect(store.ativa).toBe('a')
    store.fechar('a')
    expect(store.ativa).toBeNull()
    expect(store.abaAtiva).toBeNull()
  })

  it('fechar outra não muda a ativa; caminho desconhecido não faz nada', () => {
    const { store, ordem } = comAbas('a', 'b')
    store.fechar('a')
    store.fechar('nada')
    store.ativar('nada')
    expect(store.ativa).toBe('b')
    expect(ordem()).toEqual(['b'])
  })

  it('reordenar ignora desconhecida e repetida, e não perde nenhuma', () => {
    const { store, ordem } = comAbas('a', 'b', 'c')
    store.reordenar(['c', 'x', 'a', 'c'])
    expect(ordem()).toEqual(['c', 'a', 'b'])
    expect(store.ativa).toBe('c')
  })

  it('recentes: no máximo 10, sem repetir, o mais novo na frente, só arquivos, guardados', async () => {
    const { store } = comAbas(...Array.from({ length: 12 }, (_, i) => `f${i}`), 'f5')
    store.abrir(aba('extensao:qr', 'quadro'))
    store.abrir(aba('boas-vindas', 'boas-vindas'))
    expect(store.recentes).toEqual(['f5', 'f11', 'f10', 'f9', 'f8', 'f7', 'f6', 'f4', 'f3', 'f2'])
    await nextTick()
    setActivePinia(createPinia())
    expect(useEditorStore().recentes).toEqual(store.recentes)
  })

  it.each(['{', '7', 'null', '{"a":1}', '["a",2]'])('recentes com lixo guardado (%s) abrem vazios', (lixo) => {
    guardado.set('desktop.vscode.recentes', lixo)
    expect(useEditorStore().recentes).toEqual([])
  })

  it('alternarPainel mostra, troca e recolhe', () => {
    const store = useEditorStore()
    expect(store.painel).toBe('explorador')
    store.alternarPainel('git')
    expect(store.painel).toBe('git')
    store.alternarPainel('git')
    expect(store.painel).toBeNull()
  })
})

describe('abas', () => {
  const item = (nome: string, extra = {}) => ({ caminho: nome, nome, tipo: 'arquivo' as const, ...extra })

  it('o editor sai da extensão, a não ser que o item diga', () => {
    const editorDe = (nome: string, extra = {}) => abaDoArquivo(item(nome, extra)).editor
    expect(editorDe('README.md')).toBe('markdown')
    expect(editorDe('notas.md', { editavel: true })).toBe('codigo')
    expect(editorDe('App.vue')).toBe('codigo')
    expect(editorDe('notas.txt')).toBe('texto')
    expect(editorDe('Dockerfile')).toBe('texto')
    expect(editorDe('repo.php', { editor: 'markdown' })).toBe('markdown')
  })

  it('aplicações e Fotos têm endereço dos dados; caminho estranho não é aba fixa', () => {
    for (const aplicacao of DADOS.aplicacoes) {
      const { caminho } = abaDaAplicacao(aplicacao)
      expect(abaFixa(caminho)?.endereco).toBe(aplicacao.url)
    }
    expect(abaFixa('extensao:fotos')).toMatchObject({ editor: 'galeria', endereco: DADOS.fotos.url })
    for (const caminho of ['__proto__', 'constructor', 'extensao:x', '']) expect(abaFixa(caminho)).toBeNull()
  })

  it('linguagem da barra de estado', () => {
    expect(nomeDaLinguagem(abaDoArquivo(item('App.vue')))).toBe('Vue')
    expect(nomeDaLinguagem(abaDoArquivo(item('repo.php', { editor: 'markdown' })))).toBe('Markdown')
    expect(nomeDaLinguagem(abaDoArquivo(item('x.desconhecida')))).toBe('Texto')
  })
})

describe('contas', () => {
  it('intercalar devolve o ausente ao lugar dele, mesmo com a ordem mudada ou vizinho fechado', () => {
    expect(intercalar(['a', 'c'], ['a', 'b', 'c'], ['b'])).toEqual(['a', 'b', 'c'])
    expect(intercalar(['c', 'a'], ['a', 'b', 'c'], ['b'])).toEqual(['c', 'a', 'b'])
    expect(intercalar(['c'], ['a', 'b', 'c'], ['b'])).toEqual(['b', 'c'])
    expect(intercalar([], ['a', 'b'], ['a', 'b'])).toEqual(['a', 'b'])
    expect(intercalar(['a'], ['a', 'b'], [])).toEqual(['a'])
  })

  it('o painel nunca deixa o editor com menos de 200 px', () => {
    expect(maximoDoPainel(1440)).toBe(600)
    expect(maximoDoPainel(700)).toBe(452)
    for (const largura of [640, 700, 800, 847]) expect(largura - 48 - maximoDoPainel(largura)).toBeGreaterThanOrEqual(200)
  })
})
