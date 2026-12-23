/**
 * Como os fundos se comportam, separado das cores: qualquer fundo funciona com qualquer tema.
 * Fundo novo: uma linha aqui, um arquivo em `estilos/fundos/` e um `@import` em `principal.css`.
 */
export const fundos = [
  { id: 'solido', nome: 'Sólido', resumo: 'Cor cheia', vidro: false },
  { id: 'liquidGlass', nome: 'Liquid Glass', resumo: 'Vidro com desfoque e brilho', vidro: true }
] as const satisfies readonly { id: string; nome: string; resumo: string; vidro: boolean }[]

export type IdFundo = (typeof fundos)[number]['id']
export const FUNDO_PADRAO: IdFundo = 'solido'

export function ehFundo(valor: unknown): valor is IdFundo {
  return fundos.some((fundo) => fundo.id === valor)
}
