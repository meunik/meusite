import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { gravar, ler, remover } from '@/utilitarios/armazenar'
import { enderecoSeguro } from '@/utilitarios/endereco'
import { limitar } from '@/utilitarios/numero'
import { conciliarOrdem, mover } from '@/utilitarios/ordem'
import { ehTema } from '@/sistema/temas'
import { useAvisosStore } from '@/stores/avisos'

function armazenamentoFalso(inicial: Record<string, string> = {}) {
  const itens = new Map(Object.entries(inicial))
  vi.stubGlobal('localStorage', {
    getItem: (chave: string) => itens.get(chave) ?? null,
    setItem: (chave: string, valor: string) => itens.set(chave, valor),
    removeItem: (chave: string) => itens.delete(chave)
  })
  return itens
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('armazenar', () => {
  it('grava com o prefixo, lê de volta e remove', () => {
    const itens = armazenamentoFalso()
    expect(gravar('tema', 'light')).toBe(true)
    expect(itens.get('desktop.tema')).toBe('"light"')
    expect(ler('tema', ehTema, 'seilaColor')).toBe('light')
    remover('tema')
    expect(ler('tema', ehTema, 'seilaColor')).toBe('seilaColor')
  })

  it('devolve o padrão quando o localStorage lança, e não quebra ao gravar', () => {
    const lancar = () => { throw new Error('bloqueado') }
    vi.stubGlobal('localStorage', { getItem: lancar, setItem: lancar, removeItem: lancar })
    expect(ler('tema', ehTema, 'seilaColor')).toBe('seilaColor')
    expect(gravar('tema', 'light')).toBe(false)
    expect(() => remover('tema')).not.toThrow()
  })

  it.each([['JSON quebrado', '{"a":'], ['valor reprovado', '"tema-inventado"'], ['outro tipo', '{"__proto__":1}']])(
    'devolve o padrão com %s', (_caso, texto) => {
      armazenamentoFalso({ 'desktop.tema': texto })
      expect(ler('tema', ehTema, 'seilaColor')).toBe('seilaColor')
    })
})

it('ler com maximo não interpreta texto grande demais', () => {
  armazenamentoFalso({ 'desktop.tema': '"light"' })
  expect(ler('tema', ehTema, 'seilaColor', 7)).toBe('light')
  expect(ler('tema', ehTema, 'seilaColor', 6)).toBe('seilaColor')
})

describe('ordem', () => {
  it('conciliarOrdem tira repetido e desconhecido e põe os novos no fim', () => {
    expect(conciliarOrdem(['c', 'a', 'c', 'x'], ['a', 'b', 'c', 'd'])).toEqual(['c', 'a', 'b', 'd'])
    expect(conciliarOrdem([], ['a', 'b'])).toEqual(['a', 'b'])
    expect(conciliarOrdem(['a'], [])).toEqual([])
  })

  it('mover devolve lista nova e ignora posição de fora', () => {
    const lista = ['a', 'b', 'c']
    expect(mover(lista, 0, 2)).toEqual(['b', 'c', 'a'])
    expect(mover(lista, 2, 0)).toEqual(['c', 'a', 'b'])
    expect(mover(lista, 0, 3)).toEqual(lista)
    expect(mover(lista, -1, 0)).toEqual(lista)
    expect(lista).toEqual(['a', 'b', 'c'])
  })
})

describe('endereco', () => {
  it.each(['https://a.b', 'http://a.b', 'mailto:a@b.c', 'tel:+5521', ' https://a.b '])('aceita %s', (url) => {
    expect(enderecoSeguro(url)).toBe(url.trim())
  })
  it.each(['javascript:alert(1)', ' JavaScript:alert(1)', 'java\nscript:alert(1)', 'data:text/html,x', 'blob:https://a', '/relativo', '//a.b', '', null, undefined])(
    'recusa %s', (url) => expect(enderecoSeguro(url)).toBe(''))
  it('para iframe só passa https', () => {
    expect(enderecoSeguro('http://a.b', ['https:'])).toBe('')
    expect(enderecoSeguro('https://a.b', ['https:'])).toBe('https://a.b')
  })
})

it('limitar segura nos dois lados', () => {
  expect([limitar(5, 1, 3), limitar(0, 1, 3), limitar(2, 1, 3)]).toEqual([3, 1, 2])
})

it('aviso some sozinho, e com ms 0 fica até ser dispensado', () => {
  vi.useFakeTimers()
  setActivePinia(createPinia())
  const loja = useAvisosStore()
  loja.avisar('some')
  loja.avisar('fica', 'erro', 0)
  vi.advanceTimersByTime(4000)
  expect(loja.avisos.map((aviso) => aviso.texto)).toEqual(['fica'])
  loja.dispensar(loja.avisos[0].id)
  expect(loja.avisos).toEqual([])
})
