import type { Clausula } from '../tipos'
import type { Leitor } from './frase'
import { chamada } from '../leitura/chamadas'
import { emPalavras } from '../texto/listas'
import { tabela } from '../texto/normalizar'
import { LIGACAO } from '../vocabulario/ligacao'
import { soTem } from './frase'

/** Áreas de atuação que o visitante cita pelo nome. O que consta de cada uma é procurado nos textos do currículo. */
export const AREAS = tabela({ saude: 'saúde' })

const PODE = [
  ...LIGACAO,
  ...emPalavras('trabalhou trabalha trabalhava trabalhando atuou atua atuava esta tem experiencia no na area setor ramo publica')
]

/** "ele já trabalhou na área da saúde?", e nada além disso: só essa pergunta pode receber "Sim". */
export function areaPerguntada(c: Clausula): string | null {
  const area = Object.keys(AREAS).find((nome) => c.palavras.some((p) => p.n === nome))
  const pergunta = /(^| )(trabalh|atu|experiencia)/.test(c.frase)
  return area && pergunta && soTem(c, [...PODE, area]) ? area : null
}

export const lerArea: Leitor = (c) => {
  const area = areaPerguntada(c)
  return area ? [chamada('consultar_area', { area })] : null
}
