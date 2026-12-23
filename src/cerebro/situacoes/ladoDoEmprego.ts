import type { Clausula } from '../tipos'
import type { Leitor } from './frase'
import { CV } from '../conhecimento/dados'
import { nomeCurto } from '../conhecimento/empresas'
import { chamada, chamadaDeOrdem } from '../leitura/chamadas'
import { empresasCitadas } from '../leitura/empresas'
import { emPalavras } from '../texto/listas'
import { contem, normalizar } from '../texto/normalizar'
import { tirar } from '../texto/clausulas'

const LIGA = emPalavras(
  'ele dele marcos paulo voce o a os as um uma de da do no na em com e ne certo correto mesmo ja foi era la entao que qual quais empresa verdade acho'
)
const DE_PERIODO = emPalavras(
  'trabalhou trabalhava trabalha comecou comecar iniciou entrou saiu deixou ficou esta estava passou quando ate desde entre durante por periodo data inicio fim ano anos mes meses tempo quanto quantos janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro'
)
const PEDE_PERIODO = /(^| )(quando|que (ano|mes)|periodo|quanto tempo|quantos (anos|meses)|(19|20)\d\d|\d+ (anos?|mes|meses))( |$)/

/** As palavras dos cargos dos dados: "auxiliar", "desenvolvedor", "fullstack". */
export const DOS_CARGOS = CV.experiencia.flatMap((e) => normalizar(e.cargo).split(' ')).filter((p) => p.length > 5)
const DIZ_CARGO = /(^| )(cargo|funcao|profissao)( |$)|(^| )(era|e|foi|como) (o |um |uma )?(\S+)/

function soFalaDe(c: Clausula, nomes: string[], conhecidas: string[]): boolean {
  return !tirar(c.palavras, [...nomes, ...LIGA, ...conhecidas]).some((p) => !/^\d+$/.test(p.n))
}

/** "quando ele saiu do <emprego>?", "ele era <cargo> no <emprego>?": só aquele lado, sem dizer "Sim". Frase com
 * qualquer outra palavra segue para a ficha inteira. */
export const lerLadoDoEmprego: Leitor = (c) => {
  // "ele começou a trabalhar em 2010?": o primeiro emprego que consta, com a data dele
  if (/^(ele )?comecou( a trabalhar)? (em|desde) (19|20)\d\d( (ne|certo|correto|mesmo))?$/.test(c.frase)) return [chamadaDeOrdem('primeira')]
  const [empresa, ...outras] = empresasCitadas(c)
  if (!empresa || outras.length) return null
  const nomes = [...empresa.chaves.flatMap((k) => [k, ...k.split(' ')]), empresa.compacto].sort((a, b) => b.length - a.length)
  const pedir = (topico: string) => [chamada('consultar_curriculo', { topico, empresas: [nomeCurto(empresa.exp)] })]
  if (PEDE_PERIODO.test(c.frase) && soFalaDe(c, nomes, DE_PERIODO)) return pedir('periodo')
  const citaCargo = DOS_CARGOS.some((p) => contem(c.frase, p)) || /(^| )(cargo|funcao)( |$)/.test(c.frase)
  return citaCargo && DIZ_CARGO.test(c.frase) && soFalaDe(c, nomes, [...DOS_CARGOS, 'cargo', 'funcao', 'trabalhou', 'trabalhava', 'como', 'servicos'])
    ? pedir('cargo')
    : null
}
