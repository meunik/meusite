import { markRaw, reactive, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import type { Acao, Bloco, ContextoDoChat, Memoria, Resposta } from '@/tipos/cerebro'
import type { ResultadoDeAcao } from '@/tipos/sistema'

/** `esperando`: na fila, atrás de outra resposta. `surgindo`: o texto da resposta está aparecendo. */
export type EtapaDoTurno = 'esperando' | 'pensando' | 'surgindo' | 'pronto'
export interface AcaoFeita { acao: Acao; resultado: ResultadoDeAcao }

/** `fala` é a que aparece na tela: a da resposta ou, se uma ação falhou, a da falha. */
export interface Desfecho { resposta: Resposta; feitas: AcaoFeita[]; fala: Bloco[]; emTexto: string }

/** Um arquivo que veio do VSCode já com o texto. */
export interface Anexo { nome: string; texto: string }

/** Uma mensagem do visitante e o que veio dela. */
export interface Turno { id: number; texto: string; etapa: EtapaDoTurno; desfecho: Desfecho | null; anexo?: Anexo }

type Historico = NonNullable<ContextoDoChat['historico']>

/**
 * A conversa do Marcos Code: mensagens, fila e a memória que o cérebro devolve a cada resposta.
 * Vive enquanto a janela está aberta e não é guardada entre visitas.
 */
export const useConversaStore = defineStore('conversa', () => {
  const turnos = ref<Turno[]>([])
  /** Turnos ainda sem resposta. Os que vêm de um link só entram na tela quando chega a vez deles. */
  const fila = ref<Turno[]>([])
  /** O que a seta para cima percorre no campo. */
  const enviadas = ref<string[]>([])
  /** Só vai e volta: quem escreve e lê é o cérebro. Sem valor, a conversa não tem assunto. */
  const memoria = shallowRef<Memoria>()
  /** `vez` muda a cada anúncio: a mesma fala duas vezes seguidas também é lida duas vezes. */
  const anuncio = ref({ vez: 0, texto: '' })
  let ultimoId = 0

  function mostrar(turno: Turno): void {
    if (!turnos.value.some(({ id }) => id === turno.id)) turnos.value.push(turno)
  }

  /** Põe no fim da fila. `aVista`: quem digitou vê a mensagem na hora, depois das que já esperavam. */
  function enfileirar(texto: string, aVista: boolean, anexo?: Anexo): Turno {
    const turno = reactive<Turno>({ id: ++ultimoId, texto, etapa: 'esperando', desfecho: null, anexo })
    fila.value.push(turno)
    // A mensagem de um anexo não é para reenviar: sem ele, ela pediria outro arquivo.
    if (!anexo && enviadas.value.at(-1) !== texto) enviadas.value.push(texto)
    if (aVista) fila.value.forEach(mostrar)
    return turno
  }

  /** `markRaw`: o cérebro reconhece a lista de chamadas pela identidade, que um proxy do Vue perderia. */
  function concluir(turno: Turno, desfecho: Desfecho): void {
    turno.desfecho = markRaw(desfecho)
    turno.etapa = 'surgindo'
  }

  /** Esquece as mensagens respondidas e a memória. O que ainda espera resposta continua na tela. */
  function limpar(): void {
    turnos.value = turnos.value.filter(({ etapa }) => etapa === 'esperando')
    memoria.value = undefined
  }

  function encerrar(): void {
    fila.value = []
    enviadas.value = []
    turnos.value = []
    anuncio.value = { vez: 0, texto: '' }
    memoria.value = undefined
  }

  function anunciar(texto: string): void {
    anuncio.value = { vez: anuncio.value.vez + 1, texto }
  }

  /** As últimas falas, da mais antiga para a mais nova. */
  function historico(maximo: number): Historico {
    return turnos.value.flatMap(({ texto, desfecho }): Historico => desfecho
      ? [{ de: 'visitante', texto }, { de: 'assistente', texto: desfecho.emTexto }]
      : []).slice(-maximo)
  }

  return { turnos, fila, enviadas, memoria, anuncio, mostrar, enfileirar, concluir, limpar, encerrar, anunciar, historico }
})
