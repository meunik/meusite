import type { ChamadaInterna, Clausula, Empresa, Palavra } from '../tipos'
import type { Experiencia } from '@/tipos/dominio'
import { cronologia, nomeCurto } from '../conhecimento/empresas'
import { chamadaDeOrdem } from './chamadas'
import { empresasCitadas } from './empresas'
import { lerPremissaDePonta } from './premissaDeOrdem'
import { lerReferencia } from './referencia'
import { clausula, partirEm, semVazias, tem } from '../texto/clausulas'
import { contem } from '../texto/normalizar'
import { EMPREGO, ehMarca } from '../vocabulario/empregos'
import { emPalavras } from '../texto/listas'

export const DO_ATUAL = emPalavras('atual atualmente hoje agora esse essa este esta desse dessa deste desta disso dela')

const SO_LIGA = DO_ATUAL.concat(
  EMPREGO,
  emPalavras('emprego vaga onde qual quais quem foi era ir entrar sair comecar chegar estava ficou ser estar')
)

/** "me responde o seguinte: ... antes da <empresa>": "seguinte" só vale quando não há outra marca. */
export function marcaDeOrdem(c: Clausula): number {
  const em = c.palavras.findIndex((p) => ehMarca(p) && p.n !== 'seguinte')
  return em >= 0 ? em : c.palavras.findIndex(ehMarca)
}

/** Não dá para saber a referência: duas marcas no mesmo trecho ("antes ou depois da <empresa>") ou duas empresas
 * para uma marca ("antes da <empresa> e da <outra>"). A resposta é a ordem inteira, com as datas. */
export function referenciaDuvidosa(c: Clausula): boolean {
  const empresas = empresasCitadas(c)
  const em = marcaDeOrdem(c)
  if (em < 0 || !(empresas.length || tem(c, EMPREGO))) return false
  const partes = partirEm(c.palavras, ['e'])
  if (partes.some((l) => l.filter((p) => ehMarca(p) && p.n !== 'seguinte').length > 1)) return true
  if (empresas.length < 2) return false
  const pedacos = partirEm(c.palavras, ['e', 'ou'])
  return pedacos.some((lista, i) => {
    if (!i || lista.some(ehMarca) || !pedacos[i - 1].some(ehMarca) || !empresasCitadas(clausula(pedacos[i - 1])).length) return false
    return soNomeDeEmpresa(lista)
  })
}

function soNomeDeEmpresa(lista: Palavra[]): boolean {
  if (lista.length && ['na', 'no'].includes(lista[0].n)) return false // "antes da <empresa> e na <outra>" são duas perguntas
  const citadas = empresasCitadas(clausula(lista))
  const inicio = lista.findIndex((p) => !['de', 'da', 'do', 'a', 'o'].includes(p.n))
  if (citadas.length !== 1 || inicio < 0) return false
  return (
    empresasCitadas(clausula(lista.slice(inicio, inicio + 1))).length + empresasCitadas(clausula(lista.slice(inicio, inicio + 2))).length >
    0
  )
}

export function semReferencia(lista: Palavra[]): boolean {
  return !semVazias(lista).some((p) => !SO_LIGA.includes(p.n))
}

/** Devolve chamadas, ou null quando a frase não pergunta por ordem. Quem calcula a ordem, pelas datas, é o executar. */
export function lerOrdem(c: Clausula, empresas: Empresa[], tecnologias: string[]): ChamadaInterna[] | null {
  if (referenciaDuvidosa(c)) return [chamadaDeOrdem('completa')]
  const afirmada = lerPremissaDePonta(c, empresas, tecnologias)
  if (afirmada) return afirmada
  const entre = ehIntervalo(c, empresas)
  if (entre) return [chamadaDeOrdem('anterior', nomeCurto(entre))]
  const em = marcaDeOrdem(c)
  const resposta = em >= 0 ? lerReferencia(c, em, empresas, tecnologias) : null
  if (resposta || empresas.length || tecnologias.length) return resposta
  const ofertas = '(emprego|trabalho|empresa|cargo|experiencia|estagio)'
  function casa(padrao: string): boolean {
    return new RegExp(`(^| )${padrao}( |$)`).test(c.frase)
  }
  if (casa(`penultim[oa] ${ofertas}`)) return [chamadaDeOrdem('anterior')]
  if (casa(`primeir[oa] ${ofertas}`) || casa(`${ofertas} (profissional |dele )?mais antig[oa]`)) return [chamadaDeOrdem('primeira')]
  if (casa(`ultim[oa] ${ofertas}`) || casa(`${ofertas} (profissional |dele )?mais recente`)) return [chamadaDeOrdem('mais_recente')]
  return null
}

/** "entre a <empresa> e a <outra>": o que vem antes da mais recente das duas. */
export function ehIntervalo(c: Clausula, empresas: Empresa[]): Experiencia | null | undefined {
  if (
    !contem(c.frase, 'entre') ||
    empresas.length < 2 ||
    tem(c, ['diferenca', 'comparacao', 'compara', 'compare', 'relacao', 'semelhanca', 'melhor'])
  )
    return null
  const ordenadas = cronologia()
  return ordenadas && ordenadas.filter((exp) => empresas.some((e) => e.exp === exp)).pop()
}
