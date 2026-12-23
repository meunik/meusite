import type { TipoDeTema } from '@/tipos/sistema'

/** Um tema é só cor; o comportamento dos fundos fica em `fundos.ts`. Tema novo: uma linha aqui, um arquivo em `estilos/temas/` e um `@import` em `principal.css`. */
export const temas = [
  { id: 'seilaColor', nome: 'SeilaColor', tipo: 'escuro' },
  { id: 'light', nome: 'Light', tipo: 'claro' },
  { id: 'dark', nome: 'Dark', tipo: 'escuro' },
  { id: 'dracula', nome: 'Dracula', tipo: 'escuro' },
  { id: 'monokai', nome: 'Monokai', tipo: 'escuro' },
  { id: 'solarized', nome: 'Solarized', tipo: 'claro' }
] as const satisfies readonly { id: string; nome: string; tipo: TipoDeTema }[]

export type IdTema = (typeof temas)[number]['id']
export const TEMA_PADRAO: IdTema = 'seilaColor'

export function ehTema(valor: unknown): valor is IdTema {
  return temas.some((tema) => tema.id === valor)
}
