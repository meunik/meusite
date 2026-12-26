import { nextTick } from 'vue'
import { idDoDocumento } from './abas'

/** Quantos desenhos da tela esperar pelo texto que ainda vem do servidor: perto de 1 segundo. */
const ESPERA = 60

/** Põe o cursor no texto do arquivo, quando ele já estiver desenhado. */
export async function focarNoTexto(caminho: string, aoLado = false, selecao?: [number, number]): Promise<void> {
  if (typeof document === 'undefined') return
  await nextTick()
  const antes = document.activeElement
  const tentar = (vez: number) => requestAnimationFrame(() => {
    const campo = document.getElementById(idDoDocumento(caminho, aoLado))?.querySelector('textarea')
    if (campo) {
      campo.focus({ preventScroll: true })
      if (selecao) campo.setSelectionRange(...selecao)
    // Se a pessoa já foi para outro lugar, o cursor não a tira de lá.
    } else if (vez < ESPERA && (document.activeElement === antes || document.activeElement === document.body)) tentar(vez + 1)
  })
  tentar(1)
}

/**
 * Trocar o nome de um arquivo desenha a aba de novo. Se o cursor estava no texto dele, devolve uma função que o põe no
 * mesmo lugar do novo.
 */
export function guardarCursor(caminho: string): (novo: string) => void {
  if (typeof document === 'undefined') return () => {}
  const campo = document.activeElement
  const aoLado = [false, true].find((lado) => campo?.closest('[role=tabpanel]')?.id === idDoDocumento(caminho, lado))
  if (!(campo instanceof HTMLTextAreaElement) || aoLado === undefined) return () => {}
  const { selectionStart, selectionEnd } = campo
  return (novo) => {
    void focarNoTexto(novo, aoLado, [selectionStart, selectionEnd])
  }
}
