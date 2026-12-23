import type { ContextoCompleto, EstadoDaExecucao, Parametros, RespostaDaFerramenta } from '../tipos'
import { naoEntendi } from './conversa'
import { abrir } from './janelas'
import { pares, texto } from '../fala/blocos'
import { paresDoSetup } from '../fala/pecas'
import { falaSetup } from '../fala/setup'

export function consultarSetup(p: Parametros): RespostaDaFerramenta {
  if (!p.itens?.length) return naoEntendi()
  return { fala: falaSetup(p), sugestoes: ['Me mostra o setup dele', 'Quais tecnologias ele usa?'] }
}

export function mostrarSetup(_p: Parametros, contexto: ContextoCompleto, estado: EstadoDaExecucao): RespostaDaFerramenta {
  return {
    fala: [texto('As peças principais do setup:'), pares(paresDoSetup(['cpu', 'placa_mae', 'memoria', 'gpu', 'monitores']))],
    acoes: [abrir('setup', null, 'Abrir setup', contexto, estado)],
    sugestoes: ['Qual teclado e mouse ele usa?', 'Quais tecnologias ele usa?']
  }
}
