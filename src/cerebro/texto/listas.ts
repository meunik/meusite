/** 'a b c' vira ['a', 'b', 'c']: as listas de palavras ficam legíveis em uma linha. */
export function emPalavras(texto: string): string[] {
  return texto.split(' ')
}

export function juntarLista(itens: string[]): string {
  if (itens.length < 2) return itens.join('')
  return `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`
}

export function unicos<T>(lista: T[]): T[] {
  return lista.filter((item, i) => lista.indexOf(item) === i)
}
