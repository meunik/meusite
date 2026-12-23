import type { Leitor } from './frase'
import { CV } from '../conhecimento/dados'
import { curriculo } from '../leitura/chamadas'
import { INSTITUICOES } from '../conhecimento/formacao'
import { tem } from '../texto/clausulas'
import { emPalavras } from '../texto/listas'
import { citaCurso } from './afirmacoes/formacao'

const ESTUDOU = /(^| )(concluiu|terminou|completou|acabou|finalizou|trancou|largou|cursou|cursa|cursando|estudou|estuda|formou|formado|fez|faz)( |$)/

const DE_TRABALHO = emPalavras('trabalho trabalhou estagio site sistema projeto app aplicativo freela')

/** "ele concluiu <curso dele>?": o nome do curso, sem a palavra "curso", também pergunta pela formação. */
export const lerCurso: Leitor = (c) => {
  if (!ESTUDOU.test(c.frase)) return null
  // "fez faculdade na <instituição>": sem palavra de trabalho, a instituição não é lugar de emprego
  const naInstituicao = tem(c, INSTITUICOES) && !tem(c, DE_TRABALHO)
  return naInstituicao || CV.formacao.some((f) => citaCurso(c, f)) ? [curriculo('formacao')] : null
}
