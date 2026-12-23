/**
 * Preferências no navegador. O que sai daqui é texto de fora: outra página do mesmo endereço ou o
 * próprio visitante podem ter mexido. Por isso não existe leitura sem conferência.
 */
const PREFIXO = 'desktop.'

/** Com `maximo`, texto guardado com mais letras que isso vale o padrão, sem nem ser interpretado. */
export function ler<T>(chave: string, conferir: (valor: unknown) => valor is T, padrao: T, maximo = Infinity): T {
  try {
    const texto = localStorage.getItem(PREFIXO + chave)
    if (texto === null || texto.length > maximo) return padrao
    const valor: unknown = JSON.parse(texto)
    return conferir(valor) ? valor : padrao
  } catch {
    return padrao
  }
}

/** Devolve false quando não deu para guardar; nunca lança. */
export function gravar(chave: string, valor: unknown): boolean {
  try {
    localStorage.setItem(PREFIXO + chave, JSON.stringify(valor))
    return true
  } catch {
    return false
  }
}

export function remover(chave: string): void {
  try {
    localStorage.removeItem(PREFIXO + chave)
  } catch {
    // Sem localStorage não há o que remover.
  }
}
