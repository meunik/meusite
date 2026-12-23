import { describe, expect, it, vi } from 'vitest'
import { useCampo } from '@/aplicacoes/marcos-code/composables/useCampo'
import { comandos } from '@/cerebro'

function montar(enviadas: string[] = []) {
  const enviar = vi.fn()
  const campo = useCampo({ comandos: comandos(), enviadas: () => enviadas, enviar })
  const digitar = (texto: string) => { campo.texto.value = texto; campo.aoDigitar() }
  const teclar = (key: string, extra: Partial<KeyboardEvent> = {}) => {
    const preventDefault = vi.fn()
    campo.aoTeclar({ key, shiftKey: false, isComposing: false, preventDefault, ...extra } as unknown as KeyboardEvent)
    return preventDefault.mock.calls.length > 0
  }
  const nomes = () => campo.filtrados.value.map(({ comando }) => comando)
  return { texto: campo.texto, enviar, digitar, teclar, nomes }
}

describe('lista de comandos', () => {
  it('abre com a barra, filtra e some com espaço', () => {
    const campo = montar()
    campo.digitar('/')
    expect(campo.nomes()).toHaveLength(comandos().length)
    campo.digitar('/CO')
    expect(campo.nomes()).toEqual(['/contato', '/config'])
    campo.digitar('/config x')
    expect(campo.nomes()).toEqual([])
  })
  it('setas dão a volta e Enter envia o escolhido', () => {
    const campo = montar()
    campo.digitar('/')
    campo.teclar('ArrowUp')
    campo.teclar('Enter')
    expect(campo.enviar).toHaveBeenCalledWith(comandos().at(-1)?.comando)
    expect(campo.texto.value).toBe('')
  })
  it('Tab completa sem enviar, Shift+Tab continua saindo do campo', () => {
    const campo = montar()
    campo.digitar('/im')
    expect(campo.teclar('Tab', { shiftKey: true })).toBe(false)
    expect(campo.teclar('Tab')).toBe(true)
    expect(campo.texto.value).toBe('/imprimir ')
    expect(campo.enviar).not.toHaveBeenCalled()
  })
  it('Esc fecha e digitar de novo reabre', () => {
    const campo = montar()
    campo.digitar('/')
    campo.teclar('Escape')
    expect(campo.nomes()).toEqual([])
    campo.digitar('/a')
    expect(campo.nomes().length).toBeGreaterThan(0)
  })
})

describe('campo', () => {
  it.each(['', '   '])('vazio (%j) não envia', (texto) => {
    const campo = montar()
    campo.digitar(texto)
    campo.teclar('Enter')
    expect(campo.enviar).not.toHaveBeenCalled()
  })
  it('seta para cima percorre as enviadas e volta ao vazio', () => {
    const campo = montar(['um', 'dois'])
    campo.teclar('ArrowUp')
    expect(campo.texto.value).toBe('dois')
    campo.teclar('ArrowUp')
    campo.teclar('ArrowUp')
    expect(campo.texto.value).toBe('um')
    campo.teclar('ArrowDown')
    campo.teclar('ArrowDown')
    expect(campo.texto.value).toBe('')
  })
  it('com texto digitado, a seta para cima é do navegador; compondo acento, nada é tratado', () => {
    const campo = montar(['um'])
    campo.digitar('abc')
    expect(campo.teclar('ArrowUp')).toBe(false)
    expect(campo.teclar('Enter', { isComposing: true })).toBe(false)
    expect(campo.enviar).not.toHaveBeenCalled()
  })
})
