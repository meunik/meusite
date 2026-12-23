import type { TipoDeTema } from '@/tipos/sistema'

/** Tema novo: uma linha aqui, um arquivo em `estilos/temas/` e um `@import` em `principal.css`. */
export const temas = [
  { id: 'seilaColor', nome: 'SeilaColor', tipo: 'escuro' },
  { id: 'light', nome: 'Light', tipo: 'claro' }
] as const satisfies readonly { id: string; nome: string; tipo: TipoDeTema }[]

export type IdTema = (typeof temas)[number]['id']
export const TEMA_PADRAO: IdTema = 'seilaColor'

export function ehTema(valor: unknown): valor is IdTema {
  return temas.some((tema) => tema.id === valor)
}
