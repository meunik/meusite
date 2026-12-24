import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { materialDaJanela } from '@/sistema/fundos'
import { usePreferenciasStore } from '@/stores/preferencias'
import type { IdFundo, ParametrosDaPagina } from '@/tipos/sistema'

const guardado = new Map<string, string>()
const parametros = (extra: Partial<ParametrosDaPagina> = {}): ParametrosDaPagina => ({
  abrir: [], args: {}, comandos: [], maximizar: false, semChat: false, rapido: false, semBloqueio: false, githubFalha: false, ...extra
})

function novaVisita() {
  setActivePinia(createPinia())
  return usePreferenciasStore()
}

beforeEach(() => {
  guardado.clear()
  vi.stubGlobal('localStorage', {
    getItem: (chave: string) => guardado.get(chave) ?? null,
    setItem: (chave: string, valor: string) => { guardado.set(chave, valor) }
  })
  vi.stubGlobal('document', { documentElement: { dataset: {} } })
  vi.stubGlobal('navigator', { userAgent: 'X11; Linux x86_64', maxTouchPoints: 0 })
})
afterEach(() => vi.unstubAllGlobals())

describe('preferências', () => {
  it('sem nada guardado: padrões, e a pele do sistema do visitante', () => {
    const preferencias = novaVisita()
    expect(preferencias).toMatchObject({ tema: 'seilaColor', fundo: 'janelasDeVidro', papel: 'aurora', preferenciaDePele: 'auto', pele: 'linux' })
    expect(document.documentElement.dataset).toEqual({ tema: 'seilaColor', temaTipo: 'escuro', fundo: 'janelasDeVidro', material: 'solido', papel: 'aurora', so: 'linux' })
  })

  it('o que se escolhe vale na hora e volta na próxima visita', () => {
    const primeira = novaVisita()
    expect([primeira.definirTema('light'), primeira.definirFundo('liquidGlass'), primeira.definirPapel('ondas'), primeira.definirPele('macos')]).toEqual([true, true, true, true])
    expect(document.documentElement.dataset).toEqual({ tema: 'light', temaTipo: 'claro', fundo: 'liquidGlass', material: 'liquidGlass', papel: 'ondas', so: 'macos' })
    primeira.definirOrdemDaBarra(['b', 'a'])
    primeira.definirOrdemDosIcones(['c', 'a'])
    expect(novaVisita()).toMatchObject({
      tema: 'light', fundo: 'liquidGlass', papel: 'ondas', preferenciaDePele: 'macos', pele: 'macos', ordemDaBarra: ['b', 'a'], ordemDosIcones: ['c', 'a']
    })
  })

  it('sem escolha, o fundo é o do sistema; escolhido, fica; no automático, volta a acompanhar', () => {
    const preferencias = novaVisita()
    const fundoEm = (pele: string) => { preferencias.definirPele(pele); return preferencias.fundo }
    expect([fundoEm('windows'), fundoEm('linux'), fundoEm('macos')]).toEqual(['fosco', 'janelasDeVidro', 'liquidGlass'])
    preferencias.definirFundo('aero')
    expect([fundoEm('windows'), fundoEm('linux'), novaVisita().fundo]).toEqual(['aero', 'aero', 'aero'])
    preferencias.definirFundo('auto')
    expect([fundoEm('windows'), fundoEm('macos')]).toEqual(['fosco', 'liquidGlass'])
  })

  it('cada fundo põe o material certo na página, na janela da frente e nas de trás', () => {
    const preferencias = novaVisita()
    const partes = (id: IdFundo) => {
      preferencias.definirFundo(id)
      return [document.documentElement.dataset.material, materialDaJanela(id, true), materialDaJanela(id, false)]
    }
    expect(partes('liquidGlass')).toEqual(['liquidGlass', 'liquidGlass', 'liquidGlass'])
    expect(partes('janelasDeVidro')).toEqual(['solido', 'liquidGlass', 'liquidGlass'])
    expect(partes('barraDeVidro')).toEqual(['liquidGlass', 'solido', 'solido'])
    expect(partes('janelaEmFoco')).toEqual(['solido', 'solido', 'liquidGlass'])
  })

  it('material diferente do da página leva o tema junto; igual, não leva nada', () => {
    const preferencias = novaVisita()
    preferencias.definirTema('light')
    preferencias.definirFundo('janelasDeVidro')
    expect(preferencias.vestir('solido')).toEqual({})
    expect(preferencias.vestir('liquidGlass')).toEqual({ 'data-tema': 'light', 'data-tema-tipo': 'claro', 'data-material': 'liquidGlass' })
  })

  it('fixar e desafixar ficam guardados, e repetir desfaz', () => {
    const primeira = novaVisita()
    primeira.alternarFixacao('fotos')
    primeira.alternarFixacao('impressao')
    primeira.alternarFixacao('fotos')
    expect(novaVisita().fixacaoTrocada).toEqual(['impressao'])
  })

  it('a URL ganha do guardado e não grava', () => {
    novaVisita().definirPele('macos')
    const antes = new Map(guardado)
    const visita = novaVisita()
    visita.iniciar(parametros({ so: 'windows', tema: 'light', fundo: 'liquidGlass', papel: 'liso' }))
    expect(visita).toMatchObject({ pele: 'windows', tema: 'light', fundo: 'liquidGlass', papel: 'liso' })
    expect(guardado).toEqual(antes)
    expect(novaVisita().pele).toBe('macos')
  })

  it('valor inválido é recusado, e o da URL ignorado', () => {
    const preferencias = novaVisita()
    expect([preferencias.definirTema('xyz'), preferencias.definirFundo('xyz'), preferencias.definirPapel('xyz'), preferencias.definirPele('xyz')]).toEqual([false, false, false, false])
    preferencias.iniciar(parametros({ so: 'xyz' as 'linux' }))
    expect(preferencias.pele).toBe('linux')
    expect(guardado.size).toBe(0)
  })

  it.each(['{', '"xyz"', '[1,2]', 'null', '{"a":1}'])('lixo guardado (%s) não impede de abrir', (lixo) => {
    for (const chave of ['tema', 'fundo', 'papel', 'pele', 'ordem.barra', 'ordem.icones', 'barra.fixacao']) guardado.set(`desktop.${chave}`, lixo)
    expect(novaVisita()).toMatchObject({ tema: 'seilaColor', fundo: 'janelasDeVidro', papel: 'aurora', pele: 'linux', ordemDaBarra: [], ordemDosIcones: [], fixacaoTrocada: [] })
  })

  it('sem localStorage continua trocando', () => {
    vi.stubGlobal('localStorage', undefined)
    const preferencias = novaVisita()
    expect(preferencias.definirPele('windows')).toBe(true)
    expect(preferencias.pele).toBe('windows')
  })
})
