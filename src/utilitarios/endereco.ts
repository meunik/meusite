const ESQUEMAS_DE_LINK = ['https:', 'http:', 'mailto:', 'tel:']

/**
 * Único lugar que decide se um endereço vindo de dados ou de fora pode virar `href` ou `src`.
 * Devolve o endereço, ou '' se for relativo, inválido ou de outro esquema (`javascript:`, `data:`...).
 * Para iframe, passar `['https:']`.
 */
export function enderecoSeguro(url: unknown, esquemas: readonly string[] = ESQUEMAS_DE_LINK): string {
  const endereco = String(url ?? '').trim()
  try {
    return esquemas.includes(new URL(endereco).protocol) ? endereco : ''
  } catch {
    return ''
  }
}
