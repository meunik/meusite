import { describe, expect, it } from 'vitest'
import { destrava } from '@/componentes/bloqueio/destrava'
import type { TeclaApertada } from '@/componentes/bloqueio/destrava'

const tecla = (key: string, resto: Partial<TeclaApertada> = {}): TeclaApertada =>
  ({ key, ctrlKey: false, altKey: false, metaKey: false, isComposing: false, ...resto })
const link = { closest: (seletor: string) => (seletor === 'a[href]' ? {} : null) } as unknown as EventTarget

describe('destrava', () => {
  it.each(['a', 'Z', 'ç', 'é', '7', '/', '?', ' ', '😀', 'Enter', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    'Dead', 'Backspace', 'Delete', 'Home', 'End', 'PageUp', 'PageDown'])('"%s" destrava', (key) => {
    expect(destrava(tecla(key))).toBe(true)
  })

  it.each(['Tab', 'Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'ContextMenu', 'PrintScreen', 'Unidentified', '',
    ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`)])('"%s" não destrava', (key) => {
    expect(destrava(tecla(key))).toBe(false)
  })

  it('atalho do navegador não destrava', () => {
    expect(destrava(tecla('r', { ctrlKey: true }))).toBe(false)
    expect(destrava(tecla('ArrowLeft', { altKey: true }))).toBe(false)
    expect(destrava(tecla('l', { metaKey: true }))).toBe(false)
    expect(destrava(tecla('Enter', { ctrlKey: true }))).toBe(false)
  })

  it('texto em composição não destrava', () => expect(destrava(tecla('a', { isComposing: true }))).toBe(false))

  it('Enter num link abre o link; as outras teclas destravam mesmo ali', () => {
    expect(destrava(tecla('Enter', { target: link }))).toBe(false)
    expect(destrava(tecla('a', { target: link }))).toBe(true)
  })
})
