/** Teclas que só andam pela página quando o foco já está num controle; num campo, elas editam o texto. */
const TECLAS_NO_CONTROLE = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown', 'Enter', ' '
])
const CAMPO_DE_TEXTO = 'textarea, select, [contenteditable="true"], input:not([type="checkbox"], [type="radio"], [type="range"], [type="button"])'

type Tecla = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'altKey' | 'metaKey' | 'isComposing'>
type Alvo = Pick<Element, 'matches'> | null

/** A tecla mostra que a pessoa está navegando pelo teclado? Atalho e digitação não contam. */
export function ehNavegacao(tecla: Tecla, alvo: Alvo): boolean {
  if (tecla.ctrlKey || tecla.altKey || tecla.metaKey || tecla.isComposing) return false
  if (tecla.key === 'Tab') return true
  return TECLAS_NO_CONTROLE.has(tecla.key) && alvo !== null && !alvo.matches(`html, body, ${CAMPO_DE_TEXTO}`)
}

/**
 * Marca a raiz com `data-entrada="teclado"` enquanto a pessoa navega pelo teclado; clique e toque desmarcam.
 * O contorno de foco (`base.css`) depende dela: foco posto pelo código não mostra contorno.
 * Fica na captura da janela, para valer mesmo onde um componente para o evento.
 */
export function useModoDeEntrada(): void {
  const raiz = document.documentElement
  window.addEventListener('keydown', (evento) => {
    if (ehNavegacao(evento, evento.target instanceof Element ? evento.target : null)) raiz.dataset.entrada = 'teclado'
  }, true)
  window.addEventListener('pointerdown', () => { delete raiz.dataset.entrada }, true)
}
