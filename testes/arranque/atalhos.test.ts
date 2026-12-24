import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ehAtalho } from '@/composables/useAtalhos'
import { useBloqueioStore } from '@/stores/bloqueio'

const tecla = (key: string, extra = {}) => ({ key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...extra })

describe('atalhos', () => {
  beforeEach(() => { setActivePinia(createPinia()) })

  it('Ctrl ou Cmd com a letra, e mais nada', () => {
    expect(ehAtalho(tecla('l', { ctrlKey: true }), 'l')).toBe(true)
    expect(ehAtalho(tecla('L', { metaKey: true }), 'l')).toBe(true)
    for (const extra of [{}, { ctrlKey: true, shiftKey: true }, { ctrlKey: true, altKey: true }]) expect(ehAtalho(tecla('l', extra), 'l')).toBe(false)
    expect(ehAtalho(tecla('p', { ctrlKey: true }), 'l')).toBe(false)
  })

  it('bloquear só vale com a tela livre, e quem espera é chamado ao entrar de novo', () => {
    const bloqueio = useBloqueioStore()
    bloqueio.concluir()
    bloqueio.bloquear()
    expect(bloqueio.estado).toBe('bloqueada')
    const voltou = vi.fn()
    bloqueio.aoDestravar(voltou)
    expect(voltou).not.toHaveBeenCalled()
    bloqueio.concluir()
    expect(bloqueio.estado).toBe('livre')
    expect(voltou).toHaveBeenCalledOnce()
  })
})
