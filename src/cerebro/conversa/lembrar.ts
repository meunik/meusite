import type { Chamada, Familia, Memoria } from '@/tipos/cerebro'
import type { Assunto, Feito } from './assuntos'
import type { Lembrada, MemoriaInterna } from './memoria'
import { unicos } from '../texto/listas'
import { validar } from '../validacao/validar'
import { assuntosDe } from './assuntos'
import { memoriaVazia } from './memoria'
import { memoriaViva } from './reviver'

export { memoriaVazia }

/** Não responderam nada de que se possa querer mais. */
const SEM_RESPOSTA = ['sem_informacao', 'nao_entendi', 'saudar', 'comando_desconhecido', 'agradecer', 'app_inexistente']
/** Famílias em que se escolhe um item pela posição. */
const EM_LISTA: Familia[] = ['emprego', 'projeto', 'aplicacao']
const NADA_FEITO: Feito = { resposta: { fala: [], acoes: [] }, tema: '', fundo: '' }

function juntar(anterior: Lembrada | undefined, assunto: Assunto, chamada: Chamada, turno: number): Lembrada {
  const nova: Lembrada = { entidades: assunto.entidades, mostrado: assunto.mostrado, chamada, turno, dito: assunto.dito ?? [] }
  if (!anterior) return nova
  // duas chamadas da mesma família na mesma resposta: valem as duas
  if (anterior.turno === turno) {
    nova.entidades = unicos(anterior.entidades.concat(nova.entidades))
    nova.mostrado = unicos(anterior.mostrado.concat(nova.mostrado))
    return nova
  }
  // "o terceiro" e depois "e o quarto?": falar de um item não desfaz a lista de onde ele saiu
  const [unico] = nova.mostrado
  if (EM_LISTA.includes(assunto.familia) && nova.mostrado.length === 1 && anterior.mostrado.includes(unico)) nova.mostrado = anterior.mostrado
  const osMesmos = nova.entidades.length > 0 && nova.entidades.join() === anterior.entidades.join()
  if (osMesmos) nova.dito = unicos(anterior.dito.concat(nova.dito))
  return nova
}

/**
 * A memória nova, tirada só das chamadas já validadas e do que elas fizeram: nada do texto do visitante entra aqui.
 * Resposta sem assunto ("não tenho essa informação", "não entendi") não apaga nem troca o que se lembrava.
 */
export function lembrar(memoria: Memoria, chamadas: readonly Chamada[], agora: number, feito: Feito = NADA_FEITO): MemoriaInterna {
  if (chamadas.some((ch) => ch.ferramenta === 'limpar_conversa')) return memoriaVazia()
  const nova = memoriaViva(memoria, agora)
  nova.turno += 1
  nova.em = agora
  nova.opcoes = null
  for (const chamada of chamadas) {
    const { ferramenta, parametros } = validar(chamada)
    const guardada: Chamada = { ferramenta, parametros: { ...parametros } }
    if (ferramenta === 'pedir_esclarecimento' && parametros.sobre !== 'geral') nova.opcoes = parametros.sobre ?? null
    if (!SEM_RESPOSTA.includes(ferramenta)) nova.ultima = guardada
    for (const assunto of assuntosDe({ ferramenta, parametros }, feito)) {
      nova.porFamilia[assunto.familia] = juntar(nova.porFamilia[assunto.familia], assunto, guardada, nova.turno)
      nova.foco = assunto.familia
    }
  }
  return nova
}
