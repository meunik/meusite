import type { Clausula, Empresa, Leitura, Palavra } from '../../tipos'
import { empresasCitadas } from '../../leitura/empresas'
import { clausula, tirar } from '../../texto/clausulas'
import { emPalavras } from '../../texto/listas'
import { semCortesia } from '../frase'

/** Confere um campo da tabela fechada. Devolve o dado certo, ou null quando não há o que desmentir: valor que o campo
 * não reconhece, igual ao dos dados, ou frase com qualquer palavra que ele não entenda. */
export type Campo = (c: Clausula, leitura: Leitura) => string | null

const ABRE = ['e verdade que', 'confirma que', 'sera que', 'acho que', 'ouvi dizer que', 'me disseram que', 'soube que', 'vi que', 'entao', 'mas']

const FECHA = emPalavras('ne certo correto confirma confirme verdade isso mesmo msm sim ok obrigado obrigada valeu viu hein')

/** ", não é?" e ", não?" perguntam; sem a vírgula, o "não" pode negar a frase. */
function semPerguntaNoFim(lista: Palavra[]): Palavra[] {
  const em = lista.findIndex((p, i) => i > 0 && p.virgula && p.n === 'nao')
  const fim = clausula(lista.slice(em)).frase
  return em > 0 && /^nao( e| foi| tem)?$/.test(fim) ? lista.slice(0, em) : lista
}

function semFecho(c: Clausula): Palavra[] {
  let lista = semPerguntaNoFim(semCortesia(c).palavras)
  while (lista.length && FECHA.includes(lista[lista.length - 1].n)) lista = lista.slice(0, -1)
  const inicio = ABRE.find((trecho) => clausula(lista).frase.startsWith(`${trecho} `))
  return inicio ? lista.slice(inicio.split(' ').length) : lista
}

/** A mensagem, quando ela é uma afirmação só. Outra frase junto poderia mudar o que a primeira diz. */
export function afirmacaoUnica(leitura: Leitura): Clausula | null {
  const frases = leitura.clausulas.map(semFecho).filter((lista) => lista.length)
  return leitura.inteira && frases.length === 1 ? clausula(frases[0]) : null
}

/** A empresa citada e a frase com EMP no lugar do nome dela. null sem empresa, ou com mais de uma. */
export function comEmpresa(c: Clausula): { empresa: Empresa; frase: string } | null {
  const empresas = empresasCitadas(c)
  if (empresas.length !== 1) return null
  const [empresa] = empresas
  const nomes = [...empresa.chaves, empresa.compacto].sort((a, b) => b.length - a.length)
  const nome = nomes.find((n) => ` ${c.frase} `.includes(` ${n} `))
  return nome ? { empresa, frase: ` ${c.frase} `.replace(` ${nome} `, ' EMP ').trim() } : null
}

/** Palavras que podem estar em qualquer afirmação sobre ele sem mudar o que ela diz. */
const LIGA = emPalavras('ele dele marcos paulo o a os as um uma de da do no na em com e foi tem ter ja')

/** Verdadeiro quando sobra alguma palavra que o campo não conhece. */
export function sobraPalavra(c: Clausula, conhecidas: string[]): boolean {
  return tirar(c.palavras, [...LIGA, ...conhecidas]).length > 0
}
