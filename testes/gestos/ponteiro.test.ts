import { effectScope, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usePonteiro } from '@/composables/usePonteiro'
import { useRedimensionar } from '@/composables/useRedimensionar'

type Ouvinte = EventListenerOrEventListenerObject
/** `window` de mentira que sabe quantos ouvintes tem. O Node não entende `true` como captura ao remover. */
class JanelaFalsa extends EventTarget {
  private registro = new Map<Ouvinte, Set<string>>()
  get ouvintes() { return [...this.registro.values()].reduce((total, tipos) => total + tipos.size, 0) }
  override addEventListener(tipo: string, ouvinte: Ouvinte) {
    this.registro.set(ouvinte, (this.registro.get(ouvinte) ?? new Set()).add(tipo))
    super.addEventListener(tipo, ouvinte)
  }
  override removeEventListener(tipo: string, ouvinte: Ouvinte) {
    this.registro.get(ouvinte)?.delete(tipo)
    super.removeEventListener(tipo, ouvinte)
  }
}
let janela: JanelaFalsa
let dados: Record<string, string>

const evento = (tipo: string, x = 0, y = 0, extra: object = {}) =>
  Object.assign(new Event(tipo, { cancelable: true }), { clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, ...extra }) as unknown as PointerEvent
const enviar = (...a: Parameters<typeof evento>) => {
  const e = evento(...a)
  janela.dispatchEvent(e)
  return e
}

beforeEach(() => {
  vi.useFakeTimers()
  janela = new JanelaFalsa()
  dados = {}
  vi.stubGlobal('window', janela)
  vi.stubGlobal('document', { documentElement: { dataset: dados } })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function montar(extra: Partial<Parameters<typeof usePonteiro>[0]> = {}) {
  const opcoes = { aoIniciar: vi.fn(), aoMover: vi.fn(), aoTerminar: vi.fn(), ...extra }
  const escopo = effectScope()
  return { ...opcoes, escopo, ...escopo.run(() => usePonteiro(opcoes))! }
}

describe('usePonteiro', () => {
  it('4 px não é arraste, e o clique passa', () => {
    const p = montar()
    p.iniciar(evento('pointerdown'))
    enviar('pointermove', 4)
    enviar('pointerup', 4)
    expect(p.aoIniciar).not.toHaveBeenCalled()
    expect(p.aoTerminar).not.toHaveBeenCalled()
    expect(enviar('click').defaultPrevented).toBe(false)
    expect(janela.ouvintes).toBe(0)
  })

  it('5 px é arraste: marca a página, engole só o clique seguinte e não deixa ouvinte', () => {
    const p = montar()
    p.iniciar(evento('pointerdown', 10, 10))
    enviar('pointermove', 15, 10)
    expect(p.ativo.value).toBe(true)
    expect('arrastando' in dados).toBe(true)
    enviar('pointerup', 30, 12)
    expect(p.aoMover).toHaveBeenLastCalledWith(expect.objectContaining({ dx: 20, dy: 2 }))
    expect(p.aoTerminar).toHaveBeenCalledExactlyOnceWith(false, { vx: expect.any(Number), vy: expect.any(Number) })
    expect('arrastando' in dados).toBe(false)
    expect(enviar('click').defaultPrevented).toBe(true)
    expect(enviar('click').defaultPrevented).toBe(false)
    expect(janela.ouvintes).toBe(0)
  })

  it('sem clique depois de soltar, a armadilha se desfaz sozinha', () => {
    const p = montar()
    p.iniciar(evento('pointerdown'))
    enviar('pointermove', 50)
    enviar('pointerup', 50)
    vi.advanceTimersByTime(60)
    expect(janela.ouvintes).toBe(0)
  })

  it('Esc cancela, e o clique de soltar o botão depois também é engolido', () => {
    const p = montar()
    p.iniciar(evento('pointerdown'))
    enviar('pointermove', 50)
    expect(enviar('keydown', 0, 0, { key: 'Escape' }).defaultPrevented).toBe(true)
    expect(p.aoTerminar).toHaveBeenCalledExactlyOnceWith(true, { vx: expect.any(Number), vy: expect.any(Number) })
    vi.advanceTimersByTime(3000)
    enviar('pointerup', 50)
    expect(enviar('click').defaultPrevented).toBe(true)
    expect(janela.ouvintes).toBe(0)
  })

  it('no toque, andar antes da espera é rolagem', () => {
    const p = montar({ esperaNoToque: 280 })
    const toque = { pointerType: 'touch' }
    p.iniciar(evento('pointerdown', 0, 0, toque))
    enviar('pointermove', 9, 0, toque)
    vi.advanceTimersByTime(500)
    expect(p.aoIniciar).not.toHaveBeenCalled()
    expect(janela.ouvintes).toBe(0)
  })

  it('no toque, segurar 280 ms começa; soltar sem andar continua sendo toque', () => {
    const p = montar({ esperaNoToque: 280 })
    const toque = { pointerType: 'touch' }
    p.iniciar(evento('pointerdown', 0, 0, toque))
    enviar('pointermove', 7, 0, toque)
    vi.advanceTimersByTime(279)
    expect(p.ativo.value).toBe(false)
    vi.advanceTimersByTime(1)
    expect(p.ativo.value).toBe(true)
    enviar('pointerup', 0, 0, toque)
    expect(enviar('click').defaultPrevented).toBe(false)
    expect(janela.ouvintes).toBe(0)
  })

  it('ignora outro botão, outro ponteiro e gesto recusado', () => {
    const p = montar({ aoIniciar: () => false })
    p.iniciar(evento('pointerdown', 0, 0, { button: 2 }))
    expect(janela.ouvintes).toBe(0)
    p.iniciar(evento('pointerdown'))
    enviar('pointermove', 50, 0, { pointerId: 2 })
    expect(janela.ouvintes).toBeGreaterThan(0)
    enviar('pointermove', 50)
    expect(p.ativo.value).toBe(false)
    expect(janela.ouvintes).toBe(0)
  })

  it('botão solto fora da página cancela na volta do ponteiro', () => {
    const p = montar()
    p.iniciar(evento('pointerdown'))
    enviar('pointermove', 50)
    enviar('pointermove', 80, 0, { buttons: 0 })
    expect(p.aoTerminar).toHaveBeenCalledExactlyOnceWith(true, { vx: expect.any(Number), vy: expect.any(Number) })
  })

  it('desmontar no meio cancela e limpa tudo', () => {
    const p = montar()
    p.iniciar(evento('pointerdown'))
    enviar('pointermove', 50)
    p.escopo.stop()
    expect(p.aoTerminar).toHaveBeenCalledExactlyOnceWith(true, { vx: expect.any(Number), vy: expect.any(Number) })
    expect('arrastando' in dados).toBe(false)
    expect(janela.ouvintes).toBe(0)
  })
})

describe('useRedimensionar', () => {
  function painel(sentido: 1 | -1 = 1, inicial = 300) {
    const valor = ref(inicial)
    const aoTerminar = vi.fn()
    return { valor, aoTerminar, ...useRedimensionar({ valor, minimo: () => 180, maximo: () => 600, eixo: 'horizontal', sentido, aoTerminar }) }
  }
  const tecla = (key: string) => Object.assign(new Event('keydown', { cancelable: true }), { key }) as unknown as KeyboardEvent

  it('segue o ponteiro, respeita os limites e avisa uma vez ao soltar', () => {
    const p = painel()
    p.iniciar(evento('pointerdown', 100))
    enviar('pointermove', 150.4)
    expect(p.valor.value).toBe(350)
    enviar('pointermove', 9000)
    expect(p.valor.value).toBe(600)
    enviar('pointermove', -9000)
    expect(p.valor.value).toBe(180)
    expect(p.aoTerminar).not.toHaveBeenCalled()
    enviar('pointerup', 120)
    expect(p.aoTerminar).toHaveBeenCalledExactlyOnceWith(320)
  })

  it('sentido -1 inverte; Esc devolve; clique parado não avisa', () => {
    const p = painel(-1)
    p.iniciar(evento('pointerdown', 100))
    enviar('pointermove', 150)
    expect(p.valor.value).toBe(250)
    enviar('keydown', 0, 0, { key: 'Escape' })
    expect(p.valor.value).toBe(300)
    enviar('pointerup', 150)
    p.iniciar(evento('pointerdown', 100))
    enviar('pointerup', 100)
    expect(p.aoTerminar).not.toHaveBeenCalled()
  })

  it('setas andam 16 px, Home e End vão aos limites, e a outra seta passa direto', () => {
    const p = painel()
    p.aoTeclar(tecla('ArrowRight'))
    expect(p.valor.value).toBe(316)
    p.aoTeclar(tecla('ArrowLeft'))
    expect(p.valor.value).toBe(300)
    p.aoTeclar(tecla('Home'))
    expect(p.valor.value).toBe(180)
    p.aoTeclar(tecla('End'))
    expect(p.valor.value).toBe(600)
    const outra = tecla('ArrowUp')
    p.aoTeclar(outra)
    expect(outra.defaultPrevented).toBe(false)
    expect(p.aoTerminar).toHaveBeenCalledTimes(4)
  })

  it('valor guardado fora dos limites não cria faixa morta', () => {
    const p = painel(1, 900)
    p.iniciar(evento('pointerdown', 100))
    enviar('pointermove', 90)
    expect(p.valor.value).toBe(590)
    enviar('pointerup', 90)
  })
})
