import type { Experiencia } from '@/tipos/dominio'
import { abrirSecao } from '../vocabulario/registro'
import { CV } from './dados'
import { unicos } from '../texto/listas'
import { normalizar } from '../texto/normalizar'

const grupo = abrirSecao('empresas')

/** O que a empresa é, quando o nome diz: [como o nome ou o cargo mostram, como as pessoas chamam]. */
const RAMOS: [RegExp, string[]][] = [[/(^| )(oficio de notas|notari(al|ais)|tabelionato)( |$)/, ['cartorio', 'tabelionato']]]

const chamadasPeloRamo = (exp: Experiencia) =>
  RAMOS.filter(([padrao]) => padrao.test(normalizar(`${exp.empresa} ${exp.cargo}`))).flatMap(([, palavras]) => palavras)

/** Nome da empresa até o " - ", como as pessoas falam. */
export function nomeCurto(exp: Experiencia): string {
  return exp.empresa.split(' - ')[0]
}

export const EMPRESAS = CV.experiencia.map((exp) => {
  const nomes = exp.empresa
    .split(' - ')
    .map((n) => normalizar(n))
    .filter((n) => n.length > 3)
  // palavra marcante do nome (com 6 letras ou mais) também identifica: "ofício"
  nomes.slice().forEach((n) => {
    const inicio = n.split(' ').slice(0, 2) // o começo do nome comprido também vale: "complexo regulador"
    if (inicio.length === 2 && inicio[1].length > 5) nomes.push(inicio.join(' '))
  })
  const marcantes = normalizar(nomeCurto(exp))
    .split(' ')
    .filter((p) => p.length >= 6)
  const chaves = unicos([normalizar(exp.empresa)].concat(nomes, marcantes))
  grupo(chaves.join('|'))
  // "o 22º": o número de ordem do nome também chama a empresa
  const ordinais = normalizar(nomeCurto(exp)).match(/(?<=^| )\d+o(?= |$)/g) ?? []
  return { exp, chaves: unicos(chaves.concat(chamadasPeloRamo(exp), ordinais)), compacto: normalizar(nomeCurto(exp)).replace(/ /g, '') }
})

export function ehAtual(exp: Experiencia): boolean {
  return exp.periodo.includes('Presente')
}

/** Experiências da mais antiga para a mais nova, pela data de início. null se algum período não traz data. */
export function cronologia(): Experiencia[] | null {
  function inicio(exp: Experiencia): number {
    const data = exp.periodo.match(/(\d{2})\/(\d{4})/)
    return data ? Number(data[2]) * 12 + Number(data[1]) : NaN
  }
  if (!CV.experiencia.length || CV.experiencia.some((e) => isNaN(inicio(e)))) return null
  return CV.experiencia.slice().sort((a, b) => inicio(a) - inicio(b))
}

/** A referência sai dita na fala, com o período, para dar para conferir. Sem empresa, é o emprego atual. */
export function resumoDe(exp: Experiencia): string {
  return `**${exp.empresa}** (${exp.periodo})`
}
