/** Põe um texto na área de transferência. Devolve se deu certo. */
export async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    return copiarPeloCampo(texto)
  }
}

/** Sem HTTPS o navegador não oferece `clipboard`: seleciona o texto num campo fora da tela, copia e devolve o foco. */
function copiarPeloCampo(texto: string): boolean {
  const antes = document.activeElement
  const campo = document.createElement('textarea')
  campo.value = texto
  campo.readOnly = true
  campo.style.cssText = 'position:fixed;top:0;left:-9999px'
  document.body.append(campo)
  campo.select()
  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    campo.remove()
    if (antes instanceof HTMLElement) antes.focus({ preventScroll: true })
  }
}
