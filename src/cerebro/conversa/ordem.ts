import type { Regra } from './continuacao'
import type { Lembrada } from './memoria'
import { empresasCitadas } from '../leitura/empresas'
import { tecnologiasCitadas } from '../leitura/tecnologias'
import { chamada, chamadaDeOrdem, curriculo } from '../leitura/chamadas'
import { nomeNaTela } from '../conhecimento/familias'
import { nomeCurto } from '../conhecimento/empresas'
import { vizinhanca } from '../conhecimento/vizinhos'
import { CV } from '../conhecimento/dados'
import { em } from '../texto/porExtenso'
import { aspectoDaChamada, aspectoDe } from './aspecto'
import { citaSetup, emenda, resolvida, semAntecedente } from './continuacao'
import { comEmpresa, falarDeEmprego, referenciaDe } from './emprego'
import { emFoco } from './memoria'

const DISSO = '(disso|diss[ao]|dess[ae]|dest[ae]|del[ae]|de la|dess[ae] (emprego|empresa|trabalho))'
const SOLTA = new RegExp(`^(o que (tinha|teve|vem|veio) )?(antes|depois)( ${DISSO})?$|^(na|em) (sequencia|seguida)$`)
const COM_DISSO = new RegExp(`(^| )(antes|depois) ${DISSO}$`)
const PERGUNTA = /^(o que ele (fazia|fez)|onde (ele )?(trabalhava|trabalhou|estava|foi)|(ele )?(foi|trabalhou|trabalhava) (pra )?onde|qual( foi| era)?( o)?( emprego)?) (antes|depois)$|^(antes|depois) (o que|onde) ele (fazia|fez|trabalhava|trabalhou|estava)$/
const VIZINHO = /(^| )(anterior|posterior|seguinte|proximo)( emprego| trabalho| dele)?$/

/** "antes disso ele trabalhava na <empresa>?": o emprego de que se falava entra no lugar de "disso". */
function trocarDisso(texto: string, lembrada: Lembrada | null | undefined): string | null {
  const dito = texto.match(/(^|\s)(antes|depois) (disso|dess[ae]|del[ae])(?=[\s,])/i)
  const referencia = dito && lembrada ? referenciaDe(lembrada, /antes/i.test(dito[2])) : null
  if (!dito || !referencia) return null
  return texto.replace(dito[0], `${dito[1]}${dito[2]} ${em(referencia).replace(/^n/, 'd')}`)
}

const PONTA = /^(qual )?(e |foi |era )?(o |a |no |na )?((emprego|trabalho|empresa) )?mais (recente|nov[oa]|antig[oa])$/

/** "e o mais recente?": o emprego dessa ponta; depois de uma tecnologia, se ela aparece nele. */
const naPonta: Regra = ({ c, memoria }) => {
  const recente = c.frase.match(PONTA) && !/antig[oa]$/.test(c.frase)
  if (recente === null || !['emprego', 'tecnologia'].includes(memoria.foco ?? '')) return null
  const [termo, ...outros] = memoria.foco === 'tecnologia' ? (memoria.porFamilia.tecnologia?.entidades ?? []) : []
  const direcao = recente ? 'mais_recente' : 'primeira'
  if (!termo) return resolvida(`Qual o emprego mais ${recente ? 'recente' : 'antigo'} dele?`, chamadaDeOrdem(direcao))
  if (outros.length) return null
  const pergunta = `Ele usou ${nomeNaTela('tecnologia', termo)} no ${recente ? 'emprego atual' : 'primeiro emprego'}?`
  return resolvida(pergunta, chamada('verificar_no_emprego', { termo, ordem: direcao }))
}

/** "e antes disso?", "e no anterior?": conta a partir do emprego de que se acabou de falar. */
const vizinhos: Regra = (f) => {
  const { c, memoria, texto } = f
  const deEmprego = emFoco(memoria, 'emprego')
  if (deEmprego && /^(e )?(hoje|atualmente|no atual|o atual)$/.test(c.frase)) return resolvida('Onde ele trabalha hoje?', curriculo('emprego_atual'))
  const comDisso = trocarDisso(texto, deEmprego)
  if (comDisso && !SOLTA.test(c.frase)) return resolvida(comDisso)
  if (empresasCitadas(c).length || citaSetup(c) || memoria.foco === 'tema') return null
  const dizEmprego = /(^| )(emprego|empresa|trabalho)( |$)/.test(c.frase)
  const solta = SOLTA.test(c.frase) || COM_DISSO.test(c.frase)
  const vizinho = VIZINHO.test(c.frase) && (!dizEmprego || emenda(f))
  if (!solta && !vizinho && !PERGUNTA.test(c.frase)) return null
  const lembrada = dizEmprego ? memoria.porFamilia.emprego : deEmprego
  const antes = /(^| )(antes|anterior)( |$)/.test(c.frase)
  const referencia = lembrada ? referenciaDe(lembrada, antes) : null
  // "antes?" e "onde ele trabalhava antes?" sozinhas já se entendem: é antes do emprego atual
  if (!referencia) return COM_DISSO.test(c.frase) || (memoria.turno > 0 && (solta || (vizinho && !dizEmprego))) ? semAntecedente('emprego') : null

  const direcao = antes ? 'anterior' : 'posterior'
  const experiencia = CV.experiencia.filter((e) => nomeCurto(e) === referencia)
  const [vizinha] = vizinhanca(direcao, experiencia)?.vizinhas ?? []
  const termos = tecnologiasCitadas(c)
  if (vizinho && vizinha) {
    if (termos.length) return resolvida(comEmpresa(texto.replace(/\s*n[oa] (emprego |empresa |trabalho )?(anterior|posterior|seguinte|pr[oó]xim[oa])/i, ' lá'), nomeCurto(vizinha)))
    const topico = aspectoDe(c) ?? aspectoDaChamada(lembrada?.chamada.parametros)
    if (topico) return falarDeEmprego([nomeCurto(vizinha)], topico)
  }
  if (termos.length) return null
  const pergunta = `Onde ele trabalhou ${antes ? 'antes' : 'depois'} ${em(referencia).replace(/^n/, 'd')}?`
  return resolvida(pergunta, chamadaDeOrdem(direcao, referencia))
}

export const ordem: Regra = (f) => naPonta(f) ?? vizinhos(f)
