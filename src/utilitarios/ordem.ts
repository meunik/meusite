/** Junta a ordem guardada com o que existe hoje: tira repetido e desconhecido, põe os novos no fim. */
export function conciliarOrdem(guardada: string[], existentes: string[]): string[] {
  const validos = new Set(existentes)
  return [...new Set([...guardada.filter((id) => validos.has(id)), ...existentes])]
}

/** Lista nova com o item de `de` na posição `para`. Posição fora da lista devolve uma cópia igual. */
export function mover<T>(lista: readonly T[], de: number, para: number): T[] {
  const nova = [...lista]
  if (!(de in nova) || !(para in nova)) return nova
  nova.splice(para, 0, ...nova.splice(de, 1))
  return nova
}
