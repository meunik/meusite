import type { Frase, Regra } from './continuacao'
import { assuntoSemDados } from '../leitura/semDados'
import { empresasCitadas } from '../leitura/empresas'
import { tecnologiasCitadas } from '../leitura/tecnologias'
import { LIMITE_CHAMADAS, chamada, curriculo } from '../leitura/chamadas'
import { nomeNaTela } from '../conhecimento/familias'
import { ehAtual, nomeCurto } from '../conhecimento/empresas'
import { CV } from '../conhecimento/dados'
import { aspectoDe } from './aspecto'
import { resolvida, semAntecedente, temAssunto } from './continuacao'
import { comEmpresa, empregosDaLista, falarDeEmprego } from './emprego'
import { emFoco } from './memoria'

const VARIOS =
  /(^| )(ness[ea]s?|dess[ea]s?|nest[ea]s?|ess[ea]s|nos|nas|em todos os|em todas as|em cada|cada) (\S+ )?(empregos|trabalhos|empresas|lugares|cargos|emprego|empresa|trabalho|um|uma)( |$)/
const CADA = /(^| )cada (um|uma|emprego|empresa|trabalho)( |$)/
const PLURAL = /(^| )(empregos|trabalhos|empresas|lugares|cargos)( |$)/
const NELES = /(^| )(neles|nelas|quais deles|qual deles|quais delas|qual delas)( |$)/
const EMPREGO_DITO = /(^| )(ness[ae]|nest[ae]|dess[ae]|dest[ae]) (mesm[ao] )?(empresa|emprego|trabalho|lugar|cargo|estagio|experiencia)( |$)/
const LA = /(^| )(la|ali)( |$)/
/** "vai lá", "sei lá", "lá no github": não é um lugar de trabalho. */
const LA_SOLTO = /(^| )(vai|vamos|sei|olha|olhe|ve|veja|mostra|abre|passa|manda|da|bora) (la|ali)( |$)|(^| )(la|ali) (no|na|em|do|da|de)( |$)/
const PASSADO = /(^| )(fazia|fez|usava|usou|teve|saiu|entrou|comecou|ficou|era|eram|foi|foram|tinha|exercia|atuava|trabalhou|trabalhava|alcancou|conquistou)( |$)/

/** "foram 6, certo?": a lista de novo, para quem conta conferir. */
const QUANTOS = /^((ele )?(foram|sao|eram|teve|passou por) )(so |apenas )?(\d+|um|dois|duas|tres|quatro|cinco|seis|sete)( (empregos|empresas|trabalhos|lugares))?$/

/** "em qual ele ficou mais tempo?": o período de cada um, sem fazer a conta por ele. */
const MAIS_TEMPO = /^(em |n?[oa] )?(qual|quais|onde)( (deles|delas|emprego|empresa))? (.* )?(mais|menos) tempo$|^qual (deles |delas )?foi o mais (longo|curto)$/
/** "foi em 2015, né?", logo depois de um emprego. */
const DATA_SOLTA = /^(isso )?(foi|era|e isso foi) (em|ate|desde|de|entre) ((19|20)\d\d|\d+)( (a|ate|e) (19|20)\d\d)?( isso)?$/

const datas: Regra = ({ c, memoria }) => {
  const nomes = emFoco(memoria, 'emprego')?.entidades ?? []
  if (nomes.length > 1 && MAIS_TEMPO.test(c.frase)) return falarDeEmprego(nomes, 'periodo')
  return nomes.length === 1 && DATA_SOLTA.test(c.frase) ? falarDeEmprego(nomes, 'periodo') : null
}

const ondeUsou = (termo: string) =>
  resolvida(`Em quais empregos ele usou ${nomeNaTela('tecnologia', termo)}?`, chamada('verificar_habilidade', { termo, ressalva: 'onde' }))

/** "o que ele fazia nesses empregos?": todos os da última lista. */
const nosVarios: Regra = ({ c, memoria }) => {
  const [termo] = tecnologiasCitadas(c)
  if (QUANTOS.test(c.frase) && (emFoco(memoria, 'emprego')?.entidades.length ?? 0) > 1) return resolvida('Quais foram os empregos dele?', curriculo('experiencia'))
  if (termo && /^em (qual|quais) /.test(c.frase) && emFoco(memoria, 'emprego')) return ondeUsou(termo)
  const citouLista = (VARIOS.test(c.frase) && PLURAL.test(c.frase)) || CADA.test(c.frase)
  if (!citouLista && !(NELES.test(c.frase) && emFoco(memoria, 'emprego'))) return null
  if (CADA.test(c.frase) && !emFoco(memoria, 'emprego')) return null
  if (termo) {
    return memoria.porFamilia.emprego ? ondeUsou(termo) : null
  }
  const topico = aspectoDe(c)
  if (!topico) return null
  const todos = empregosDaLista(memoria)
  const anteriores = CV.experiencia.filter((e) => !ehAtual(e)).map(nomeCurto)
  const pediuAnteriores = /(^| )(anteriores|antigos|passados)( |$)/.test(c.frase)
  return falarDeEmprego(pediuAnteriores ? anteriores : todos, topico)
}

/** "e as tecnologias desse?": o emprego de que se falou, e não o Marcos. */
const DESSE = /(^| )(dess[ea]|dest[ea]|ness[ea]|nest[ea])$/

/** Sem dizer onde: "e o que ele fazia?", "quando ele saiu?", logo depois de falar de um emprego. */
function semLugar({ c, memoria }: Frase, topico: string | null): string[] | null {
  const lembrada = emFoco(memoria, 'emprego')
  if (!lembrada || !topico || topico === 'chefia' || temAssunto(c)) return null
  const hoje = CV.experiencia.filter(ehAtual).map(nomeCurto)
  const doAtual = lembrada.entidades.length === 1 && hoje.includes(lembrada.entidades[0])
  // "quais tecnologias ele usa?" é a pergunta geral, e não a do emprego
  const geral = topico === 'tecnologias_do_emprego' ? !PASSADO.test(c.frase) : topico === 'atividades' && !PASSADO.test(c.frase) && !doAtual
  if ((geral && !DESSE.test(c.frase)) || /(^| )(antes|depois|anterior|primeir[oa]|ultim[oa])( |$)/.test(c.frase)) return null
  return lembrada.entidades.length ? lembrada.entidades : null
}

/** "lá", "nessa empresa": o emprego lembrado. Sem ele, ou com mais de um, pergunta. */
const noLugar: Regra = (f) => {
  const { c, memoria, texto } = f
  if (empresasCitadas(c).length) return null
  const topico = aspectoDe(c)
  const dito = EMPREGO_DITO.test(c.frase) || (LA.test(c.frase) && !LA_SOLTO.test(c.frase))
  const pronome = !dito && /(^| )(nel[ea]|nisso)( |$)/.test(c.frase) && memoria.foco === 'emprego'
  if (topico !== 'chefia' && topico !== 'periodo' && assuntoSemDados(c)) return null
  if (!dito && !pronome) {
    const nomes = semLugar(f, topico)
    return nomes && falarDeEmprego(nomes, topico)
  }
  const formacao = emFoco(memoria, 'formacao')
  // "e lá, o que fazia?": quem faz algo faz no emprego, mesmo que se tenha falado da faculdade no meio
  const doTrabalho = !!memoria.porFamilia.emprego && !!topico && topico !== 'periodo'
  if (formacao && !doTrabalho && !/(^| )(emprego|empresa|trabalho|trabalhou|trabalhava)( |$)/.test(c.frase)) return resolvida('Qual a formação dele?', chamada('consultar_curriculo', { topico: 'formacao' }))
  const termos = tecnologiasCitadas(c)
  const lembrada = memoria.porFamilia.emprego
  if (!lembrada) return topico || termos.length || EMPREGO_DITO.test(c.frase) ? semAntecedente('emprego', topico) : null
  // "lá" depois de uma lista: a tecnologia sai com todos os empregos em que aparece, e o visitante vê qual é
  if (lembrada.entidades.length > 1 && termos.length === 1) return ondeUsou(termos[0])
  if (lembrada.entidades.length !== 1) return semAntecedente('emprego', topico)
  const [empresa] = lembrada.entidades
  const pergunta = comEmpresa(texto, empresa)
  if (topico && !termos.length && (topico === 'periodo' || !/\d/.test(c.frase))) return falarDeEmprego([empresa], topico, pergunta)
  // com tecnologia, ano ou outra condição, quem lê é o interpretar, e quem confere é o executar
  return termos.length > LIMITE_CHAMADAS ? null : resolvida(pergunta)
}

/** "quais tecnologias ele usou nele?", depois de um projeto: a ficha do projeto, que traz as tecnologias, sem afirmar nada. */
const noProjeto: Regra = ({ c, memoria }) => {
  const lembrada = emFoco(memoria, 'projeto')
  if (!lembrada?.entidades.length || empresasCitadas(c).length) return null
  const feito = /^((ele |ela )?(foi|e) )?feit[oa] (com|em) (o )?(que|qual)( .*)?$/.test(c.frase)
  const solta = lembrada.entidades.length === 1 && (feito || c.palavras.length <= 3)
  if (!solta && !/(^| )(nel[ea]s?|del[ea]s|nisso|la|ness[ea]s? projetos?)( |$)/.test(c.frase)) return null
  if (!feito && aspectoDe(c) !== 'tecnologias_do_emprego' && !tecnologiasCitadas(c).length) return null
  return resolvida('Quais as tecnologias desse projeto?', chamada('consultar_projeto', { projetos: lembrada.entidades }))
}

export const lugar: Regra = (f) => noProjeto(f) ?? datas(f) ?? nosVarios(f) ?? noLugar(f)
