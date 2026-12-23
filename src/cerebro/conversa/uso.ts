import type { Regra } from './continuacao'
import { EMPRESAS, nomeCurto } from '../conhecimento/empresas'
import { nomeNaTela } from '../conhecimento/familias'
import { NOMES_DE_CARGOS, tecnologiasDe } from '../conhecimento/nomes'
import { empresasCitadas } from '../leitura/empresas'
import { tecnologiasCitadas } from '../leitura/tecnologias'
import { em } from '../texto/porExtenso'
import { emPalavras, juntarLista } from '../texto/listas'
import { ausente } from '../texto/presenca'
import { citaSetup, resolvida } from './continuacao'
import { comEmpresa, falarDeEmprego } from './emprego'
import { emFoco } from './memoria'
import { falarDeTecnologia } from './tecnologia'

const VERBO = /(^|[^\p{L}])(usou|usava|usa|utilizou|utilizava|aplicou)(?![\p{L}])/iu
/** Já diz o que usou, ou pergunta o quê: não falta a tecnologia na frase. */
const COM_OBJETO = /(^| )(que|qual|quais|quanto|quando|onde|outr[oa]s?|mais|tecnologias?|linguage(m|ns)|ferramentas?|frameworks?|stacks?)( |$)/
/** "usou onde?", "usou em 2020?", "usa todo dia?": a tecnologia lembrada, com o que os dados têm. */
const SO_USO = /^(ele )?(ja )?(usou|usava|usa) (onde|quando|em (19|20)\d\d|todo dia|sempre|diariamente|ate hoje|ainda)$/
const LA = /(^| )(la|ali|ness[ae] (empresa|emprego|trabalho|lugar))( |$)/
const POSICAO = /(^| )n[oa] ((emprego|trabalho|empresa) (atual|anterior)|(primeir[oa]|atual) (emprego|trabalho|empresa))( |$)/

const NO_PASSADO = /^(ele )?(ja )?(usou|usava|utilizou|utilizava|mexia com|trabalhava com|programava em) (.+)$/
const OUTROS_CARGOS = emPalavras('frontend backend fullstack junior pleno senior analista estagiario programador dev devops')
const ERA_CARGO = /^(ele )?(era|foi|atuava como|trabalhava como) (o |um )?(.+)$/

/** "usava docker, né?" e "era estagiário?", logo depois de um emprego: é daquele emprego que se fala. */
const noEmprego: Regra = ({ c, memoria, texto }) => {
  const [empresa, ...outras] = emFoco(memoria, 'emprego')?.entidades ?? []
  if (!empresa || outras.length || empresasCitadas(c).length) return null
  const usado = c.frase.match(NO_PASSADO)?.at(-1)
  const dali = EMPRESAS.filter((e) => nomeCurto(e.exp) === empresa).flatMap((e) => tecnologiasDe(e.exp))
  if (usado && (tecnologiasCitadas(c).length ? !/\d/.test(c.frase) : !ausente(usado, dali))) return resolvida(comEmpresa(texto.replace(/,\s*(né|certo|n[aã]o [eé])\s*\?*$/i, ''), empresa))
  const cargo = c.frase.match(ERA_CARGO)?.at(-1)
  return cargo && (OUTROS_CARGOS.includes(cargo) || !ausente(cargo, NOMES_DE_CARGOS)) ? falarDeEmprego([empresa], 'cargo', `Ele era ${cargo} ${em(empresa)}?`) : null
}

/** "ele sabe docker?" e depois "usou na <empresa>, né?": a tecnologia entra na frase, e quem confere é o `executar`. */
const daTecnologia: Regra = ({ c, memoria, texto }) => {
  if (memoria.foco !== 'tecnologia' || !VERBO.test(texto) || (COM_OBJETO.test(c.frase) && !SO_USO.test(c.frase))) return null
  if (tecnologiasCitadas(c).length || citaSetup(c)) return null
  const termos = memoria.porFamilia.tecnologia?.entidades ?? []
  const lembrado = memoria.porFamilia.emprego?.entidades ?? []
  const la = LA.test(c.frase) && lembrado.length === 1
  const citadas = empresasCitadas(c)
  if (termos.length && !citadas.length && SO_USO.test(c.frase)) return falarDeTecnologia(termos, /onde/.test(c.frase) ? 'onde' : 'tempo')
  if (!termos.length || !(la || citadas.length || POSICAO.test(c.frase))) return null
  const nomes = juntarLista(termos.map((t) => nomeNaTela('tecnologia', t)))
  const comTecnologia = texto.replace(/^\s*(ent[aã]o|e|mas|ah)[\s,]+/i, '').replace(VERBO, `$1$2 ${nomes}`).replace(/ (isso|ele|ela)(?=[\s,?]|$)/i, '')
  if (!la) return resolvida(comTecnologia)
  const [empresa] = lembrado.filter((nome) => nome !== nomeCurto(citadas[0]?.exp ?? { empresa: '' }))
  return empresa ? resolvida(comTecnologia.replace(/(^|\s)(l[aá]|ali|ness[ae] \S+)(?=[\s,?]|$)/i, `$1${em(empresa)}`)) : null
}

export const uso: Regra = (f) => noEmprego(f) ?? daTecnologia(f)
