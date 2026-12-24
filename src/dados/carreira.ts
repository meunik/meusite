/** Mês em que cada fase começou, conforme a experiência de `json/curriculo.json`. */
interface Inicio { ano: number; mes: number }

/** O primeiro emprego da lista: 22º Ofício de Notas. */
export const INICIO_DA_PROFISSAO: Inicio = { ano: 2016, mes: 4 }
/** O primeiro em que o cargo é só de desenvolvimento: B2Fly. No anterior ele já programava, junto com outra função. */
export const INICIO_COMO_DEV: Inicio = { ano: 2019, mes: 6 }

/** Anos completos até `agora`. */
export function anosDesde({ ano, mes }: Inicio, agora: Date): number {
  return Math.floor(((agora.getFullYear() - ano) * 12 + agora.getMonth() + 1 - mes) / 12)
}
