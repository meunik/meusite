import type { Regra } from './continuacao'
import type { ParametrosPessoais } from '../catalogo/pessoal'
import { chamada } from '../leitura/chamadas'
import { resolvida, temAssunto } from './continuacao'

const DADO = /^(qual (e )?)?(o |a )?(nome|idade|raca|cor|peso|profissao)( (dela|dele))?$/
const COMO_CHAMA = /^como (e que )?((ela|ele) )?(se )?chama$/
const ABERTA = /^(como|onde|quando|quantos|quanto|quem|o que|com o que|de onde) /
const ELA = /(^| )(ela|dela)( |$)/
const ELE = /(^| )(ele|dele)( |$)/

/** Depois de "ele é casado?" ou "ele tem pet?": "qual o nome dela?", "qual a raça?". "Ele" só é o gato se foi dele que se falou. */
export const pessoal: Regra = ({ c, memoria }) => {
  const { ultima } = memoria
  if (ultima?.ferramenta !== 'consultar_pessoal' || temAssunto(c)) return null
  const { assuntos = [] } = ultima.parametros as ParametrosPessoais
  const daEsposa = assuntos.includes('estado_civil')
  const ela = ELA.test(c.frase)
  if (!DADO.test(c.frase) && !COMO_CHAMA.test(c.frase) && !(ela && ABERTA.test(c.frase))) return null
  if (ELE.test(c.frase) && !assuntos.includes('pets') && !assuntos.includes('filhos')) return null
  return ela && daEsposa
    ? resolvida('Qual o nome da esposa dele?', chamada('consultar_pessoal', { assuntos: ['estado_civil'], detalhe: true }))
    : resolvida('Qual o nome?', chamada('consultar_pessoal', { assuntos, detalhe: true }))
}
