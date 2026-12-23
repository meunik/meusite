import type { Chamada, Familia, Lembranca, Memoria } from '@/tipos/cerebro'

export const FAMILIAS_DE_ASSUNTO: Familia[] = [
  'emprego',
  'tecnologia',
  'setup',
  'projeto',
  'aplicacao',
  'janela',
  'impressao',
  'tema',
  'formacao',
  'idioma'
]

/** O que já foi contado de um emprego; "me fala mais" traz o que falta. */
export type Nivel = 'descricao' | 'resultados' | 'tecnologias'

export interface Lembrada extends Lembranca {
  dito: Nivel[]
}

/** A memória por dentro do cérebro: a de `@/tipos/cerebro` com dois campos a mais, que quem guarda não precisa conhecer. */
export interface MemoriaInterna extends Memoria {
  porFamilia: Partial<Record<Familia, Lembrada>>
  /** A última chamada respondida, mesmo a que não tem família ("quem é ele?", um pedido de esclarecimento). */
  ultima: Chamada | null
}

export function memoriaVazia(): MemoriaInterna {
  return { turno: 0, em: 0, foco: null, porFamilia: {}, opcoes: null, ultima: null }
}

/** O assunto da última resposta que teve um: o do foco e os que saíram junto com ele. */
export function emFoco(memoria: MemoriaInterna, familia: Familia): Lembrada | null {
  const atual = memoria.foco && memoria.porFamilia[memoria.foco]
  const pedida = memoria.porFamilia[familia]
  return atual && pedida && pedida.turno === atual.turno ? pedida : null
}
