/** Desenho das letras do letreiro, em blocos: não depende da fonte de quem visita. */
const LETRAS: Record<string, string[]> = {
  M: ['10001', '11011', '10101', '10001', '10001'],
  A: ['0110', '1001', '1111', '1001', '1001'],
  R: ['1110', '1001', '1110', '1010', '1001'],
  C: ['0111', '1000', '1000', '1000', '0111'],
  O: ['0110', '1001', '1001', '1001', '0110'],
  S: ['0111', '1000', '0110', '0001', '1110'],
  D: ['1110', '1001', '1001', '1001', '1110'],
  E: ['1111', '1000', '1110', '1000', '1111']
}
export const ALTURA_DO_LETREIRO = 5

/** O caminho do SVG de uma palavra que começa na coluna `coluna`, e a coluna logo depois dela. */
export function desenharPalavra(palavra: string, coluna = 0): { traco: string; fim: number } {
  let x = coluna
  const blocos = [...palavra].flatMap((letra) => {
    const inicio = x
    x += LETRAS[letra][0].length + 1
    return LETRAS[letra].flatMap((linha, y) => [...linha].map((ponto, i) => (ponto === '1' ? `M${inicio + i} ${y}h1v1h-1z` : '')))
  })
  return { traco: blocos.join(''), fim: x }
}
