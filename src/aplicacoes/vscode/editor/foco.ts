import { nextTick } from 'vue'
import { idDoDocumento } from './abas'

/** Põe o cursor no texto do arquivo, quando ele já estiver desenhado. */
export async function focarNoTexto(caminho: string): Promise<void> {
  if (typeof document === 'undefined') return
  await nextTick()
  requestAnimationFrame(() => document.getElementById(idDoDocumento(caminho))?.querySelector('textarea')?.focus({ preventScroll: true }))
}
