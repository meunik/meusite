/** Leitura de uma marca HTML dentro de um README, sem interpretar nada. */

/** Somem com o conteúdo. */
export const SOMEM_INTEIRAS = new Set(['script', 'style', 'svg', 'iframe', 'object', 'template', 'video', 'audio'])
/** Separam parágrafos. */
export const DE_BLOCO = new Set(['p', 'div', 'table', 'thead', 'tbody', 'tr', 'summary', 'details', 'blockquote', 'pre', 'section', 'center', 'figure', 'dl', 'dt', 'dd'])
/** Somem, e o conteúdo fica. */
export const SOLTAS = new Set(('b strong i em u s del ins sub sup small big font span kbd code samp var tt mark abbr cite q picture source img input ' +
  'label button form nav header footer main article aside figcaption caption colgroup col td th a embed link meta body html head title math canvas noscript').split(' '))
const MAXIMO_DA_MARCA = 2000

export interface Marca { nome: string; fecha: boolean; texto: string; fim: number }

/** Lê `<nome ...>`, respeitando `>` dentro de aspas. */
export function lerMarca(texto: string, i: number): Marca | null {
  const inicio = /^<(\/?)([a-z][a-z0-9-]*)/i.exec(texto.slice(i, i + 40))
  if (!inicio) return null
  const limite = Math.min(texto.length, i + MAXIMO_DA_MARCA)
  for (let j = i + inicio[0].length; j < limite; j++) {
    if (texto[j] === '>') return { nome: inicio[2].toLowerCase(), fecha: Boolean(inicio[1]), texto: texto.slice(i, j + 1), fim: j + 1 }
    if ((texto[j] === '"' || texto[j] === "'") && texto[j - 1] === '=') {
      const fecha = texto.slice(j + 1, limite).indexOf(texto[j])
      if (fecha >= 0) j += fecha + 1
    }
  }
  return null
}

export function atributo(marca: string, nome: 'href' | 'alt'): string {
  const achado = new RegExp(`\\s${nome}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i').exec(marca)
  return achado?.[1] ?? achado?.[2] ?? achado?.[3] ?? ''
}
