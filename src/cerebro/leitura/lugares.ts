import type { ChamadaInterna, Clausula } from '../tipos'
import { MACS } from '../conhecimento/aparelhos'
import { chamada, pedirSetup } from './chamadas'
import { aparelhosCitados } from './setup/citados'
import { termosDepois } from './tecnologias'
import { tem } from '../texto/clausulas'
import { normalizar } from '../texto/normalizar'
import { NAO_E_LUGAR } from '../vocabulario/frases'
import { SETUP_GERAL } from '../vocabulario/setup'

export function lugarDeTrabalho(c: Clausula): string {
  const achados = termosDepois(
    c,
    /(^| )(trabalha|trabalhou|trabalhava|trabalhando|atua|atuou|estagiou) ((.* )?(na|no|pela|pelo)|pra|pro|para) /
  )
  const nome = achados[0] || ''
  return nome && !NAO_E_LUGAR.includes(normalizar(nome).split(' ')[0]) ? nome : ''
}

/** Pergunta sobre o sistema do PC: o que os dados têm são as peças e os outros aparelhos. */
export const SISTEMAS = ['macos', 'linux', 'windows', 'ubuntu']

export const USO_DE_SISTEMA = SETUP_GERAL.concat(['usa', 'usou', 'utiliza', 'roda', 'rodando', 'tem', 'sistema', 'notebook'])

export function pecasDoSistema(c: Clausula, tecnologias: string[]): ChamadaInterna[] {
  const aparelhos = aparelhosCitados(c)
  if (aparelhos.length && tecnologias.some((tec) => SISTEMAS.concat(['android', 'ios']).includes(tec))) {
    return [pedirSetup(['outros'], aparelhos, ['sistema'])]
  }
  if (!tecnologias.some((tec) => SISTEMAS.includes(tec))) return []
  if (tem(c, SETUP_GERAL)) return [chamada('consultar_setup', { itens: ['cpu', 'placa_mae', 'outros'] })]
  return tecnologias.includes('macos') && tem(c, USO_DE_SISTEMA) ? [pedirSetup(['outros'], MACS, [])] : []
}
