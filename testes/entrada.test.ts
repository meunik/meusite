import assert from 'node:assert/strict'
import { describe, it } from 'vitest'
import { ehNavegacao } from '@/composables/useModoDeEntrada'

const tecla = (key: string, mais = {}) => ({ key, ctrlKey: false, altKey: false, metaKey: false, isComposing: false, ...mais })
const botao = { matches: () => false }
const campo = { matches: () => true }

describe('modo de entrada', () => {
  it('Tab sempre é navegação', () => {
    for (const alvo of [botao, campo, null]) assert.equal(ehNavegacao(tecla('Tab'), alvo), true)
  })

  it('setas, Home, End, páginas, Enter e Espaço contam só num controle', () => {
    for (const key of ['ArrowDown', 'ArrowLeft', 'Home', 'End', 'PageUp', 'PageDown', 'Enter', ' ']) {
      assert.equal(ehNavegacao(tecla(key), botao), true, key)
      assert.equal(ehNavegacao(tecla(key), campo), false, `${key} no campo`)
      assert.equal(ehNavegacao(tecla(key), null), false, `${key} sem alvo`)
    }
  })

  it('letra, Esc, atalho e composição não contam', () => {
    for (const key of ['a', 'Escape', 'Shift']) assert.equal(ehNavegacao(tecla(key), botao), false, key)
    for (const mais of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }, { isComposing: true }]) {
      assert.equal(ehNavegacao(tecla('Tab', mais), botao), false)
    }
  })
})
