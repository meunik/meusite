import type { Regra } from './continuacao'
import { curriculo } from '../leitura/chamadas'
import { resolvida, temAssunto } from './continuacao'
import { emFoco } from './memoria'
import { CV } from '../conhecimento/dados'
import { citaCurso } from '../situacoes/afirmacoes/formacao'

const ANDAMENTO =
  /(^| )(terminou|concluiu|completou|acabou|formou|formado|trancou|largou|abandonou|desistiu|parou|finalizou|incompleto|completo|completa|concluido|concluida|cursando|fazendo|ainda (faz|cursa|estuda))( |$)/

const QUANDO = /^(isso )?(foi )?(em que ano|quando|que ano|em \d{4})( (foi( isso)?|ele (se )?(terminou|formou|concluiu)))?$/

/** "ele terminou?", depois da formação: o estado de cada curso, como está nos dados. */
export const formacao: Regra = ({ c, memoria }) => {
  // "qual o nível?", depois dos idiomas: os dados têm
  if (emFoco(memoria, 'idioma') && /^(e )?(qual|que)( e)?( o)? nivel( del[ea]s?)?$/.test(c.frase)) return resolvida('Qual o nível dele nos idiomas?', curriculo('idiomas'))
  // com o nome do curso, a frase já se entende sozinha, e quem lê é o interpretar
  return emFoco(memoria, 'formacao') && !CV.formacao.some((f) => citaCurso(c, f)) && (ANDAMENTO.test(c.frase) || QUANDO.test(c.frase)) && !temAssunto(c) ? resolvida('Qual a formação dele?', curriculo('formacao')) : null
}
