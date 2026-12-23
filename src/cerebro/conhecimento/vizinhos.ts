import type { Experiencia } from '@/tipos/dominio'
import { cronologia, ehAtual } from './empresas'

export interface Vizinhanca {
  /** O emprego de onde se conta; sem empresa citada, o atual. */
  referencia: Experiencia
  /** O que vem antes (ou depois) da referência, do mais perto para o mais longe. */
  vizinhas: Experiencia[]
}

/** Os empregos antes ou depois da referência, pelas datas. null se os dados não trazem as datas. */
export function vizinhanca(ordem: 'anterior' | 'posterior', citadas: Experiencia[] | null): Vizinhanca | null {
  const ordenadas = cronologia()
  if (!ordenadas) return null
  const antes = ordem === 'anterior'
  const atuais = ordenadas.filter(ehAtual)
  const candidatas = ordenadas.filter((e) => (citadas || (atuais.length ? atuais : ordenadas.slice(-1))).includes(e))
  const referencia = antes ? candidatas[0] : candidatas[candidatas.length - 1]
  const em = ordenadas.indexOf(referencia)
  return { referencia, vizinhas: antes ? ordenadas.slice(0, em).reverse() : ordenadas.slice(em + 1) }
}
