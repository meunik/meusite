import { boasVindas, falaDeFalha, falaEmTexto, mostrarAnexo, responder } from '@/cerebro'
import { useAmbiente } from '@/composables/useAmbiente'
import { executarAcao } from '@/sistema/acoes'
import { ocupar } from '@/sistema/diagnostico'
import { useAvisosStore } from '@/stores/avisos'
import { useConversaStore } from '@/stores/conversa'
import type { Anexo, Turno } from '@/stores/conversa'
import type { Resposta } from '@/tipos/cerebro'
import { montarContexto } from './contexto'

/** O cérebro lê até aqui; mostrar mais daria a entender que o resto foi lido. */
export const MAXIMO_DA_MENSAGEM = 600
const PAUSA_PENSANDO = 260

/** O que a conversa pede à tela. Os números são ids de turno. */
export interface TelaDaConversa {
  /** Vai até o turno e volta a acompanhar a conversa. */
  irPara(turno: number): Promise<void>
  /** Vai até o turno, a não ser que o visitante tenha rolado para outro lugar. */
  acompanhar(turno: number): Promise<void>
  irParaOComeco(): Promise<void>
  /** Resolve quando o texto da resposta terminou de aparecer. */
  surgir(turno: number): Promise<void>
  /** Mostra de uma vez o texto que está surgindo. */
  completarTexto(): void
}

/** O fim não deixa meio emoji para trás. */
export function aparar(bruto: string): { texto: string; cortou: boolean } {
  const texto = bruto.trim()
  if (texto.length <= MAXIMO_DA_MENSAGEM) return { texto, cortou: false }
  return { texto: texto.slice(0, MAXIMO_DA_MENSAGEM).replace(/[\uD800-\uDBFF]$/, '').trim(), cortou: true }
}

/** Liga o visitante ao cérebro e o cérebro ao sistema: uma mensagem por vez, na ordem em que chegaram. */
export function useConversa(tela: TelaDaConversa) {
  const conversa = useConversaStore()
  const { movimento } = useAmbiente()
  let respondendo = false
  let encerrada = false

  function lerMensagem(bruto: string): string {
    const { texto, cortou } = aparar(bruto)
    if (cortou) useAvisosStore().avisar(`Mensagem longa: só os primeiros ${MAXIMO_DA_MENSAGEM} caracteres foram enviados.`, 'aviso')
    return texto
  }

  const pausa = () => new Promise<void>((pronto) => {
    if (movimento.value === 'normal') setTimeout(pronto, PAUSA_PENSANDO)
    else pronto()
  })

  /** Executa as ações na ordem. Se uma falhou, a fala é trocada: o chat nunca diz "abri" sem ter aberto. */
  function aplicar(turno: Turno, resposta: Resposta): void {
    const feitas = resposta.acoes.filter(({ tipo }) => tipo !== 'limpar').map((acao) => ({ acao, resultado: executarAcao(acao) }))
    const falhas = feitas.filter(({ resultado }) => !resultado.ok).flatMap(({ acao, resultado }) => falaDeFalha(acao, resultado))
    const fala = falhas.length ? falhas : resposta.fala
    conversa.concluir(turno, { resposta, feitas, fala, emTexto: falaEmTexto(fala) })
  }

  /** `/limpar` sozinho não tem fala: sobra a abertura. Com outro pedido junto, a resposta dele fica. */
  async function limpar(turno: Turno): Promise<void> {
    conversa.limpar()
    await tela.irParaOComeco()
    if (turno.desfecho?.fala.length) conversa.turnos.unshift(turno)
    else conversa.anunciar(falaEmTexto(boasVindas().fala))
  }

  async function atender(turno: Turno): Promise<void> {
    conversa.mostrar(turno)
    turno.etapa = 'pensando'
    await tela.acompanhar(turno.id)

    const responderAoTurno = async () => (turno.anexo ? mostrarAnexo(turno.anexo, conversa.memoria) : responder(turno.texto, montarContexto()))
    const [resposta] = await Promise.all([responderAoTurno(), pausa()])
    if (encerrada) return
    conversa.memoria = resposta.memoria
    aplicar(turno, resposta)
    if (resposta.acoes.some(({ tipo }) => tipo === 'limpar')) await limpar(turno)
    if (turno.desfecho?.fala.length) {
      conversa.anunciar(turno.desfecho.emTexto)
      await tela.surgir(turno.id)
    }
    turno.etapa = 'pronto'
    await tela.acompanhar(turno.id)
  }

  async function atenderFila(): Promise<void> {
    if (respondendo) return
    respondendo = true
    const liberar = ocupar()
    try {
      while (conversa.fila.length && !encerrada) await atender(conversa.fila.shift()!)
    } finally {
      respondendo = false
      liberar()
    }
  }

  /** O que o visitante digitou ou clicou. */
  function enviar(bruto: string): void {
    const texto = lerMensagem(bruto)
    if (!texto) return
    tela.completarTexto()
    const turno = conversa.enfileirar(texto, true)
    void tela.irPara(turno.id)
    void atenderFila()
  }

  /** Frases que chegam prontas, do link ou de quem abriu a janela. Vem de fora: só texto passa. */
  function receber(pedidos: unknown): void {
    const frases = (Array.isArray(pedidos) ? pedidos : [pedidos]).filter((frase) => typeof frase === 'string')
    frases.map(lerMensagem).filter(Boolean).forEach((texto) => conversa.enfileirar(texto, false))
    if (conversa.fila.length) void atenderFila()
  }

  /** Arquivos que o VSCode mandou com "Abrir no Chat". */
  function receberAnexos(anexos: unknown): void {
    const validos = (Array.isArray(anexos) ? anexos : []).filter((anexo): anexo is Anexo => typeof anexo?.nome === 'string' && typeof anexo.texto === 'string')
    validos.forEach((anexo) => conversa.enfileirar(`Mostra o arquivo "${anexo.nome}"`, false, anexo))
    if (validos.length) void atenderFila()
  }

  /** A janela fechou: a conversa acaba, e a resposta que estiver a caminho é descartada. */
  function encerrar(): void {
    encerrada = true
    tela.completarTexto()
    conversa.encerrar()
  }

  return { enviar, receber, receberAnexos, encerrar }
}
