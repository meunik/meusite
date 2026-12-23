/** Põe cada caminho de `ausentes` de volta na lista, logo depois do vizinho que vinha antes dele na ordem guardada. */
export function intercalar(abertas: readonly string[], guardados: readonly string[], ausentes: readonly string[]): string[] {
  const lista = [...abertas]
  guardados.forEach((caminho, indice) => {
    if (!ausentes.includes(caminho) || lista.includes(caminho)) return
    const anterior = guardados.slice(0, indice).findLast((candidato) => lista.includes(candidato))
    lista.splice(anterior === undefined ? 0 : lista.indexOf(anterior) + 1, 0, caminho)
  })
  return lista
}
