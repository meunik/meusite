import type { AssuntoPessoal, ParametrosPessoais } from '../catalogo/pessoal'
import type { Regra } from './continuacao'
import { chamada } from '../leitura/chamadas'
import { tem } from '../texto/clausulas'
import { GATO } from '../vocabulario/pessoal'
import { resolvida, temAssunto } from './continuacao'

const NOME = /^(qual (e )?)?(o )?nome( (dela|dele))?$|^como (e que )?((ela|ele) )?(se )?chama$|^quem (e )?(ela|essa|essa mulher|essa moca)( na foto)?$/
const DADO = /^(qual (e )?)?(o |a )?(idade|raca|cor|peso|profissao)( (dela|dele))?$/
const ABERTA = /^(como|onde|quando|quantos|quanto|o que|com o que|de onde) /
const ELA = /(^| )(ela|dela|essa)( |$)/
const ELE = /(^| )(ele|dele)( |$)/

const responder = (assuntos: AssuntoPessoal[], sabe: boolean) =>
  resolvida('Qual o nome?', chamada('consultar_pessoal', sabe ? { assuntos } : { assuntos, detalhe: true }))

/** Depois de uma resposta com a foto: "qual o nome dela?", "e o <gato>?", "qual a raça?". "Ela" é a esposa; "ele" só é o gato se foi dele que se falou. */
export const pessoal: Regra = ({ c, memoria }) => {
  const { ultima } = memoria
  if (ultima?.ferramenta !== 'consultar_pessoal') return null
  if (tem({ frase: c.frase.replace(/^(e )?(o )?/, '') }, GATO) && c.palavras.length <= 2) return responder(['pets'], true)
  if (temAssunto(c)) return null
  const { assuntos = [] } = ultima.parametros as ParametrosPessoais
  const nome = NOME.test(c.frase)
  const [ela, ele] = [ELA.test(c.frase), ELE.test(c.frase)]
  if (!nome && !DADO.test(c.frase) && !(ela && ABERTA.test(c.frase))) return null
  if (ela) return responder(['estado_civil'], nome)
  if (!ele) return responder(assuntos, nome)
  return assuntos.includes('pets') || assuntos.includes('filhos') ? responder(['pets'], nome) : null
}
