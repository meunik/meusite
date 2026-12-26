import { describe, expect, it } from 'vitest'
import { avancar, criarJogo, pular, velocidade, type Jogo } from '@/abertura/jogo'

const QUADRO = 1 / 60
/** A borda da direita num celular estreito (360 px) e num computador. */
const BORDAS = [85, 138]

/** Sorteio repetível. */
function dado(semente: number) {
  let estado = semente
  return () => (estado = (estado * 16807) % 2147483647) / 2147483647
}

function jogarSozinho(jogo: Jogo, segundos: number, borda: number, sorte: () => number) {
  for (let quadro = 0; quadro < segundos * 60 && !jogo.acabou; quadro++) {
    const proximo = jogo.bugs.find(({ x, pulado }) => !pulado && x > 6)
    if (proximo && jogo.altura === 0 && (proximo.x - 14) / velocidade(jogo) < 0.17) pular(jogo)
    avancar(jogo, QUADRO, borda, sorte)
  }
}

describe('o minigame da abertura', () => {
  it.each(BORDAS)('sempre dá para passar: quem pula na hora certa nunca bate (borda %d)', (borda) => {
    for (let semente = 1; semente <= 30; semente++) {
      const jogo = criarJogo()
      jogarSozinho(jogo, 90, borda, dado(semente * 7919))
      expect(jogo.acabou, `semente ${semente}, ${jogo.pulados} pulados`).toBe(false)
      expect(jogo.pulados).toBeGreaterThan(50)
    }
  })

  it('quem não faz nada bate no primeiro bug, com tempo para reagir', () => {
    const jogo = criarJogo()
    let quadros = 0
    while (!jogo.acabou && quadros < 600) { avancar(jogo, QUADRO, 85, () => 0.5); quadros++ }
    expect(jogo.acabou).toBe(true)
    expect(jogo.pulados).toBe(0)
    expect(quadros / 60).toBeGreaterThan(1.5)
  })

  it.each([[0, 40], [0, 20], [6, 9], [3, 2], [0, -6]])('começa de onde o laço estava, e o bug em cena não derruba (altura %d, bug em %d)', (altura, bug) => {
    const jogo = criarJogo({ altura, bug })
    expect(jogo.altura).toBe(altura)
    expect(jogo.bugs[0]?.x).toBe(bug)
    for (let quadro = 0; quadro < 72; quadro++) avancar(jogo, QUADRO, 138, () => 0.5)
    expect(jogo.acabou).toBe(false)
    expect(jogo.pulados).toBe(0)
  })

  it('o pulo pedido um pouco antes de cair vale; pedido cedo demais, não', () => {
    const cairCom = (falta: number) => {
      const jogo = criarJogo()
      jogo.falta = 1e6
      jogo.altura = 1
      jogo.subida = 0
      const queda = Math.sqrt(2 / 185)
      if (falta <= queda) { avancar(jogo, queda - falta, 138); pular(jogo) }
      for (let quadro = 0; quadro < 12; quadro++) avancar(jogo, QUADRO, 138)
      return jogo.altura
    }
    expect(cairCom(0.05)).toBeGreaterThan(3)
    const cedo = criarJogo()
    cedo.falta = 1e6
    pular(cedo); avancar(cedo, QUADRO, 138)
    pular(cedo)
    for (let quadro = 0; quadro < 60; quadro++) avancar(cedo, QUADRO, 138)
    expect(cedo.altura).toBe(0)
  })

  it('acelera até um teto, e uma aba que volta do fundo não atravessa a tela', () => {
    const jogo = criarJogo()
    expect(velocidade({ ...jogo, pulados: 10 })).toBeGreaterThan(velocidade(jogo))
    expect(velocidade({ ...jogo, pulados: 500 })).toBe(velocidade({ ...jogo, pulados: 5000 }))
    avancar(jogo, 60, 138, () => 0.5)
    expect(jogo.distancia).toBeLessThan(3)
  })
})
