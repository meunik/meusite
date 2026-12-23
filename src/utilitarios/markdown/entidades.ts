const NOMES = new Map([
  ['nbsp', '\u00a0'], ['lt', '<'], ['gt', '>'], ['quot', '"'], ['amp', '&'], ['apos', "'"], ['copy', '©'], ['reg', '®'], ['trade', '™'],
  ['mdash', '\u2014'], ['ndash', '–'], ['hellip', '…'], ['bull', '•'], ['middot', '·'], ['rarr', '→'], ['larr', '←'], ['times', '×']
])
const ENTIDADE = /^&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]{2,8}));/i

/** Lê a entidade que começa em `i`. O valor é sempre texto: `&lt;` nunca volta a ser marcação. */
export function lerEntidade(texto: string, i: number): { valor: string; fim: number } | null {
  const achado = ENTIDADE.exec(texto.slice(i, i + 12))
  if (!achado) return null
  const [inteira, decimal, hexa, nome] = achado
  const fim = i + inteira.length
  if (nome) {
    const valor = NOMES.get(nome.toLowerCase())
    return valor === undefined ? null : { valor, fim }
  }
  const ponto = decimal ? Number(decimal) : parseInt(hexa, 16)
  return { valor: ponto < 32 || ponto > 0x10ffff ? '' : String.fromCodePoint(ponto), fim }
}

export function decodificarEntidades(texto: string): string {
  let saida = ''
  for (let i = 0; i < texto.length;) {
    const entidade = texto[i] === '&' ? lerEntidade(texto, i) : null
    saida += entidade ? entidade.valor : texto[i]
    i = entidade ? entidade.fim : i + 1
  }
  return saida
}
