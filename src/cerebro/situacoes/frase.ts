import type { ChamadaInterna, Clausula, ContextoCompleto } from '../tipos'
import { clausula, tirar } from '../texto/clausulas'
import { emPalavras } from '../texto/listas'
import { CORTESIA, CUMPRIMENTO } from '../vocabulario/pedidos'

/** Lê uma frase e devolve as chamadas, ou null quando não é com ela. */
export type Leitor = (c: Clausula, contexto: ContextoCompleto) => ChamadaInterna[] | null

/** Palavras que não mudam a pergunta. "voce" fica de fora: "o que você faz" não é "o que ele faz". */
const ENCHIMENTO = emPalavras(
  'o a os as um uma ele dele nele marcos paulo de do da dos das em no na nos nas me ai entao ja se eu mano moco amigo cara rapaz pra pro para ne certo hein mesmo msm tambem beleza blz'
)

/** A frase sem cumprimento nem cortesia: "oi, por favor, ..." não muda a pergunta. */
export function semCortesia(c: Clausula): Clausula {
  return clausula(tirar(c.palavras, [...CORTESIA, ...CUMPRIMENTO]))
}

/** O que sobra da frase sem as palavras de enchimento nem o verbo ser. As leituras comparam a essência inteira: palavra
 * que elas não conhecem faz a frase seguir para as regras de sempre. */
export function essencia(c: Clausula): string {
  return clausula(tirar(c.palavras, [...ENCHIMENTO, 'e'])).frase
}

/** Verdadeiro quando não há na frase nenhuma palavra fora das permitidas. */
export function soTem(c: Clausula, permitidas: string[]): boolean {
  return !tirar(c.palavras, permitidas).length
}
