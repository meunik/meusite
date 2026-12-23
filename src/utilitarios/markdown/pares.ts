/** Achar onde fecham o código, os colchetes e o destino de um link, sem expressão regular que volte atrás. */

/** Endereço ou título maior que isto não é lido como link. */
const MAXIMO_DO_DESTINO = 2000

export function repeticoes(texto: string, i: number): number {
  let fim = i
  while (texto[fim] === texto[i]) fim++
  return fim - i
}

export interface Pares {
  /** Começo do código em linha → começo das crases que o fecham. */
  codigos: Map<number, number>
  /** Posição de `[` → posição do `]` dele. Colchete dentro de código não conta. */
  colchetes: Map<number, number>
}

function fimDoCodigo(texto: string, de: number, crases: number): number {
  for (let i = texto.indexOf('`', de); i >= 0; i = texto.indexOf('`', i)) {
    const quantas = repeticoes(texto, i)
    if (quantas === crases) return i
    i += quantas
  }
  return -1
}

export function acharPares(texto: string, comEscape: boolean): Pares {
  const codigos = new Map<number, number>()
  const colchetes = new Map<number, number>()
  const abertos: number[] = []
  const semFim = new Set<number>() // se N crases não fecham daqui para a frente, não se procura de novo
  for (let i = 0; i < texto.length; i++) {
    const sinal = texto[i]
    if (sinal === '\\' && comEscape) i++
    else if (sinal === '[') abertos.push(i)
    else if (sinal === ']') {
      const abre = abertos.pop()
      if (abre !== undefined) colchetes.set(abre, i)
    } else if (sinal === '`') {
      const crases = repeticoes(texto, i)
      const fim = semFim.has(crases) ? -1 : fimDoCodigo(texto, i + crases, crases)
      if (fim < 0) semFim.add(crases)
      else codigos.set(i, fim)
      i = (fim < 0 ? i : fim) + crases - 1
    }
  }
  return { codigos, colchetes }
}

function pularEspacos(texto: string, i: number): number {
  while (texto[i] === ' ' || texto[i] === '\n' || texto[i] === '\t') i++
  return i
}

/** Lê `(destino "título")` a partir de `i`. O título é descartado. */
export function lerDestino(texto: string, i: number): { destino: string; fim: number } | null {
  if (texto[i] !== '(') return null
  const comAngulo = texto[(i = pularEspacos(texto, i + 1))] === '<'
  const inicio = comAngulo ? i + 1 : i
  let nivel = 0
  for (i = inicio; ; i++) {
    const sinal = texto[i]
    if (sinal === undefined || sinal === '\n' || i - inicio > MAXIMO_DO_DESTINO) return null
    if (comAngulo ? sinal === '>' : sinal === ' ' || (sinal === ')' && nivel === 0)) break
    if (sinal === '(') nivel++
    else if (sinal === ')') nivel--
    else if (sinal === '\\') i++
  }
  const destino = texto.slice(inicio, i)
  i = pularEspacos(texto, comAngulo ? i + 1 : i)
  if (texto[i] === '"' || texto[i] === "'") {
    const fecha = texto.slice(i + 1, i + MAXIMO_DO_DESTINO).indexOf(texto[i])
    if (fecha < 0) return null
    i = pularEspacos(texto, i + fecha + 2)
  }
  return texto[i] === ')' ? { destino, fim: i + 1 } : null
}
