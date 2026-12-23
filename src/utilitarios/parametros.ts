/** Leitura de parâmetros da URL. Todo valor é texto de fora: ou passa pela conferência, ou não existe. */

export function ligado(busca: URLSearchParams, nome: string): boolean {
  return busca.get(nome) === '1'
}

/** O valor, se for um dos aceitos; senão `undefined`. */
export function umDe<T>(busca: URLSearchParams, nome: string, conferir: (valor: unknown) => valor is T): T | undefined {
  const valor = busca.get(nome)
  return conferir(valor) ? valor : undefined
}

/** `a, B,,c` vira `['a', 'b', 'c']`. */
export function lista(busca: URLSearchParams, nome: string): string[] {
  return (busca.get(nome) ?? '').split(',').map((item) => item.trim().toLowerCase()).filter(Boolean)
}

/** `?vscode.arquivo=X` vira `{ vscode: { arquivo: 'X' } }`. Sem protótipo: `__proto__` é um nome como outro qualquer. */
export function agrupados(busca: URLSearchParams): Record<string, Record<string, unknown>> {
  const grupos: Record<string, Record<string, unknown>> = Object.create(null)
  for (const [nome, valor] of busca) {
    const ponto = nome.indexOf('.')
    if (ponto <= 0 || ponto === nome.length - 1) continue
    const grupo = (grupos[nome.slice(0, ponto)] ??= Object.create(null) as Record<string, unknown>)
    grupo[nome.slice(ponto + 1)] = valor
  }
  return grupos
}
