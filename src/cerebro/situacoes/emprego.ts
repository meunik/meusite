import type { Clausula, Ordem, Parametros } from '../tipos'
import type { Leitor } from './frase'
import { TECNOLOGIAS } from '../conhecimento/habilidades'
import { chamada } from '../leitura/chamadas'
import { tecnologiasCitadas } from '../leitura/tecnologias'
import { emPalavras } from '../texto/listas'
import { contem } from '../texto/normalizar'
import { CONHECER } from '../vocabulario/frases'
import { LIGACAO } from '../vocabulario/ligacao'
import { soTem } from './frase'

const LUGAR = '(emprego|trabalho|empresa|experiencia)'
const POSICOES: [RegExp, Ordem][] = [
  [new RegExp(`(^| )n[oa] (${LUGAR} (anterior|passad[oa])|(antig[oa]|penultim[oa]) ${LUGAR})( |$)`), 'anterior'],
  [new RegExp(`(^| )n[oa] (${LUGAR} (atual|de hoje|de agora)|atual ${LUGAR})( |$)`), 'mais_recente'],
  [new RegExp(`(^| )n[oa] primeir[oa] ${LUGAR}( |$)`), 'primeira']
]

const PODE = [
  ...CONHECER,
  ...LIGACAO,
  ...emPalavras(
    'usava utilizava mexia programava trabalhava desenvolvia no na emprego trabalho empresa experiencia anterior passado passada antigo antiga penultimo penultima atual hoje agora primeiro primeira'
  )
]

/** "ele usava php no emprego anterior?": uma tecnologia e um emprego dito pela posição, e mais nada. */
export function tecnologiaNoEmprego(c: Clausula): Parametros | null {
  const tecnologias = tecnologiasCitadas(c)
  const ordem = POSICOES.find(([padrao]) => padrao.test(c.frase))?.[1]
  if (!ordem || tecnologias.length !== 1 || contem(c.frase, 'nao') || !soTem(c, [...TECNOLOGIAS, ...PODE])) return null
  return { termo: tecnologias[0], ordem }
}

export const lerTecnologiaNoEmprego: Leitor = (c) => {
  const pedido = tecnologiaNoEmprego(c)
  return pedido && [chamada('verificar_no_emprego', pedido)]
}
