/** O que a regra precisa saber de um `KeyboardEvent`; assim ela se testa sem navegador. */
export type TeclaApertada = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'altKey' | 'metaKey' | 'isComposing'> & { target?: EventTarget | null }

/** Além das de caractere, que têm um símbolo só em `key`. */
const TECLAS = new Set([
  'Enter', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Dead',
  'Backspace', 'Delete', 'Home', 'End', 'PageUp', 'PageDown'
])

export function estaEmLink(alvo?: EventTarget | null): boolean {
  return !!(alvo as Partial<Element> | null | undefined)?.closest?.('a[href]')
}

/** Tab, modificador sozinho, F1 a F12 e atalho do navegador ficam com o navegador; Enter num link abre o link. */
export function destrava(evento: TeclaApertada): boolean {
  if (evento.isComposing || evento.ctrlKey || evento.altKey || evento.metaKey) return false
  if (evento.key === 'Enter' && estaEmLink(evento.target)) return false
  return TECLAS.has(evento.key) || [...evento.key].length === 1
}
