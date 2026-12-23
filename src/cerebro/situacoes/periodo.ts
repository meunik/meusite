import type { Leitor } from './frase'
import { chamada } from '../leitura/chamadas'
import { tem } from '../texto/clausulas'
import { emPalavras } from '../texto/listas'
import { soTem } from './frase'

const ANO = /^(19|20)\d\d$/

const PEDE = emPalavras('onde que qual quais fazia estava trabalhava atuava emprego empresa cargo')

const LIGA = emPalavras('ele marcos o a em no na de do da ano era foi fez trabalhou trabalho mesmo ne la por volta e ja como dele durante janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro')

/** "onde ele estava em 2020?". Quem compara o ano com os períodos é o executor. */
export const lerPeriodo: Leitor = (c) => {
  const anos = c.palavras.filter((p) => ANO.test(p.n)).map((p) => p.n)
  if (anos.length !== 1 || !tem(c, PEDE) || !soTem(c, [...PEDE, ...LIGA, ...anos])) return null
  return [chamada('consultar_periodo', { ano: anos[0] })]
}
