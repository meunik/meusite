import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DefinicaoApp } from '@/tipos/aplicacoes'

vi.mock('@/sistema/registro', () => {
  const app = (id: string, apelidos: string[] = []) => ({ id, apelidos, titulo: id, largura: 600, altura: 400, larguraMinima: 300, alturaMinima: 200 }) as unknown as DefinicaoApp
  const aplicacoes = [app('marcos-code', ['chat']), app('curriculo'), app('vscode', ['code'])]
  return { aplicacoes, acharApp: (nome: string) => aplicacoes.find((a) => a.id === nome || a.apelidos?.includes(nome)) ?? null }
})
const { iniciar } = await import('@/arranque/iniciar')
const { useJanelasStore } = await import('@/stores/janelas')
const { useBloqueioStore } = await import('@/stores/bloqueio')
const { useAvisosStore } = await import('@/stores/avisos')

async function abrirPagina(busca: string) {
  const abrirPedidos = iniciar(busca)
  const janelas = useJanelasStore()
  janelas.definirArea({ largura: 1440, altura: 852 })
  await abrirPedidos()
  return { janelas, bloqueio: useBloqueioStore(), apps: () => janelas.retratos.map((janela) => janela.app) }
}

describe('arranque', () => {
  beforeEach(() => { setActivePinia(createPinia()) })

  it('sem parâmetros: bloqueada, com o Marcos Code já aberto por baixo', async () => {
    const { bloqueio, apps } = await abrirPagina('')
    expect(bloqueio.estado).toBe('bloqueada')
    expect(apps()).toEqual(['marcos-code'])
  })

  it('o pedido fica na frente do chat, com os argumentos dele, mesmo por apelido', async () => {
    const { janelas, apps } = await abrirPagina('abrir=curriculo,code&vscode.arquivo=README.md&curriculo.secao=projetos&max=1')
    expect(apps()).toEqual(['marcos-code', 'curriculo', 'vscode'])
    expect(janelas.ativa).toMatchObject({ app: 'vscode', args: { arquivo: 'README.md' }, maximizada: true })
    expect(janelas.janelas.find((janela) => janela.app === 'curriculo')).toMatchObject({ args: { secao: 'projetos' }, maximizada: false })
  })

  it.each(['android', 'ios'])('no %s começa na tela inicial; o que o link pede abre', async (so) => {
    expect((await abrirPagina(`so=${so}`)).apps()).toEqual([])
    setActivePinia(createPinia())
    expect((await abrirPagina(`so=${so}&abrir=curriculo`)).apps()).toEqual(['curriculo'])
    setActivePinia(createPinia())
    expect((await abrirPagina(`so=${so}&cmd=oi`)).apps()).toEqual(['marcos-code'])
  })

  it.each(['naoexiste', '__proto__', 'constructor'])('abrir=%s abre só o chat, sem aviso', async (nome) => {
    const { apps } = await abrirPagina(`abrir=${nome}&max=1&__proto__.x=1`)
    expect(apps()).toEqual(['marcos-code'])
    expect(useAvisosStore().avisos).toEqual([])
  })

  it('semchat vale, a não ser que haja frases', async () => {
    expect((await abrirPagina('abrir=curriculo&semchat=1')).apps()).toEqual(['curriculo'])
    setActivePinia(createPinia())
    expect((await abrirPagina('semchat=1&cmd=oi')).apps()).toEqual(['marcos-code'])
  })

  it('as frases só chegam ao chat, e os avisos à tela, depois de destravar', async () => {
    const doze = Array.from({ length: 12 }, (_, i) => `cmd=f${i}`).join('&')
    const { janelas, bloqueio } = await abrirPagina(`abrir=curriculo&${doze}`)
    const chat = () => janelas.janelas.find((janela) => janela.app === 'marcos-code')
    expect(chat()?.args).toEqual({})
    expect(useAvisosStore().avisos).toEqual([])
    bloqueio.destravar()
    bloqueio.concluir()
    expect(chat()?.args.comandos).toHaveLength(10)
    expect(useAvisosStore().avisos).toHaveLength(1)
  })

  it('bloqueio=0 já nasce livre e envia as frases', async () => {
    const { janelas, bloqueio } = await abrirPagina('bloqueio=0&cmd=oi')
    expect(bloqueio.estado).toBe('livre')
    expect(janelas.ativa?.args).toEqual({ comandos: ['oi'] })
  })
})
