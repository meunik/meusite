import { effectScope, nextTick, shallowRef } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { maiorZoom } from '@/aplicacoes/impressao/composables/useAjusteDeFolha'
import { ALTURA_DA_FOLHA, LARGURA_DA_FOLHA, calcularEscala } from '@/aplicacoes/impressao/composables/useEscalaDaFolha'
import { useEscolhaDaFolha } from '@/aplicacoes/impressao/composables/useEscolhaDaFolha'
import { descrever, layoutValido, lerOcultar } from '@/aplicacoes/impressao/escolha'
import type { ArgsApp } from '@/tipos/sistema'

function montar(inicial: ArgsApp) {
  const args = shallowRef(inicial)
  const escolhido = effectScope().run(() => useEscolhaDaFolha(() => args.value))!
  return { args, ...escolhido }
}

describe('argumentos de fora', () => {
  it('seções em lista ou em texto, na ordem dos dados, sem desconhecida nem repetida', () => {
    expect(lerOcultar(['projetos', 'resumo'])).toEqual(['resumo', 'projetos'])
    expect(lerOcultar(' projetos , nada,projetos,__proto__')).toEqual(['projetos'])
    for (const vazio of ['', undefined, null, 7, {}, []]) expect(lerOcultar(vazio)).toEqual([])
  })

  it('só vale modelo que existe', () => {
    expect(layoutValido('moderno')).toBe(true)
    for (const invalido of ['Moderno', '', '__proto__', 'constructor', undefined, ['moderno']]) expect(layoutValido(invalido)).toBe(false)
  })
})

describe('useEscolhaDaFolha', () => {
  it('sem argumentos ou com valor inválido: Clássico com tudo', () => {
    for (const args of [{}, { layout: 'xyz', ocultar: 'nada' }]) {
      expect(descrever(montar(args).escolha)).toBe('Clássico, com todas as seções')
    }
  })

  it('abrir de novo troca só o que veio', async () => {
    const { args, escolha } = montar({ layout: 'moderno', ocultar: 'projetos' })
    expect(descrever(escolha)).toBe('Moderno, sem Projetos')
    args.value = {}
    await nextTick()
    expect(escolha).toEqual({ layout: 'moderno', ocultar: ['projetos'] })
    args.value = { layout: 'timeline' }
    await nextTick()
    expect(escolha).toEqual({ layout: 'timeline', ocultar: ['projetos'] })
    args.value = { ocultar: [] }
    await nextTick()
    expect(escolha).toEqual({ layout: 'timeline', ocultar: [] })
  })

  it('liga e desliga seções', () => {
    const { escolha, alternarSecao } = montar({})
    alternarSecao('idiomas', false)
    alternarSecao('resumo', false)
    expect(escolha.ocultar).toEqual(['resumo', 'idiomas'])
    alternarSecao('resumo', true)
    expect(escolha.ocultar).toEqual(['idiomas'])
  })
})

describe('tamanho', () => {
  it('cabe inteiro: não encolhe nem procura', () => {
    const cabe = vi.fn(() => true)
    expect(maiorZoom(cabe)).toBe(1)
    expect(cabe).toHaveBeenCalledTimes(1)
  })

  it('acha o maior zoom que cabe, sem passar dele e sem descer de 0,45', () => {
    for (const limite of [0.5, 0.731, 0.88, 0.999]) {
      const zoom = maiorZoom((valor) => valor <= limite)
      expect(zoom).toBeLessThanOrEqual(limite)
      expect(limite - zoom).toBeLessThan(0.004)
    }
    expect(maiorZoom(() => false)).toBe(0.45)
  })

  it('a prévia cabe na largura e na altura, e nunca passa do tamanho real', () => {
    expect(calcularEscala(LARGURA_DA_FOLHA / 2, ALTURA_DA_FOLHA)).toBeCloseTo(0.5)
    expect(calcularEscala(LARGURA_DA_FOLHA, ALTURA_DA_FOLHA / 4)).toBeCloseTo(0.25)
    expect(calcularEscala(LARGURA_DA_FOLHA / 2)).toBeCloseTo(0.5)
    expect(calcularEscala(5000)).toBe(1)
    expect(calcularEscala(0, 0)).toBe(0.1)
  })
})
