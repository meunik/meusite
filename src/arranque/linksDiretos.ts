import { ehFundo } from '@/sistema/fundos'
import { ehPapel } from '@/sistema/papeis'
import { ehPele } from '@/sistema/peles'
import { ehTema } from '@/sistema/temas'
import type { ParametrosDaPagina } from '@/tipos/sistema'
import { agrupados, ligado, lista, umDe } from '@/utilitarios/parametros'

/** Um link não pode enfileirar frases sem fim no chat: com uma LLM, cada uma seria um pedido pago. */
export const MAXIMO_DE_COMANDOS = 10
export const MAXIMO_POR_COMANDO = 600

const frases = (busca: URLSearchParams) => busca.getAll('cmd').map((frase) => frase.trim()).filter(Boolean)

/** Tudo o que um link direto pode pedir. O que não for reconhecido é ignorado. */
export function lerParametros(texto: string): ParametrosDaPagina {
  const busca = new URLSearchParams(texto)
  return {
    abrir: lista(busca, 'abrir'),
    args: agrupados(busca),
    comandos: frases(busca).slice(0, MAXIMO_DE_COMANDOS).map((frase) => frase.slice(0, MAXIMO_POR_COMANDO)),
    tema: umDe(busca, 'tema', ehTema),
    fundo: umDe(busca, 'fundo', ehFundo),
    papel: umDe(busca, 'papel', ehPapel),
    so: umDe(busca, 'so', ehPele),
    maximizar: ligado(busca, 'max'),
    semChat: ligado(busca, 'semchat'),
    rapido: ligado(busca, 'rapido'),
    semBloqueio: busca.get('bloqueio') === '0',
    githubFalha: busca.get('github') === 'falha'
  }
}

/** O que contar ao visitante quando o link passou dos limites. */
export function avisosDosLimites(texto: string): string[] {
  const todas = frases(new URLSearchParams(texto))
  const avisos: string[] = []
  if (todas.length > MAXIMO_DE_COMANDOS) {
    avisos.push(`O link trazia ${todas.length} mensagens. Só as ${MAXIMO_DE_COMANDOS} primeiras foram enviadas.`)
  }
  if (todas.slice(0, MAXIMO_DE_COMANDOS).some((frase) => frase.length > MAXIMO_POR_COMANDO)) {
    avisos.push(`Uma mensagem do link passava de ${MAXIMO_POR_COMANDO} caracteres e foi cortada.`)
  }
  return avisos
}
