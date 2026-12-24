/** Conta quantas vezes cada visitante pediu algo na última janela de tempo. Só na memória. */
export function criarRitmo(maximo: number, janela: number, relogio: () => number = Date.now) {
  const vezes = new Map<string, number[]>()

  /** `false`: passou do limite. */
  return function passar(quem: string): boolean {
    const desde = relogio() - janela
    for (const [chave, horas] of vezes) if ((horas.at(-1) ?? 0) <= desde) vezes.delete(chave)
    const recentes = (vezes.get(quem) ?? []).filter((hora) => hora > desde)
    if (recentes.length >= maximo) return false
    vezes.set(quem, [...recentes, relogio()])
    return true
  }
}
