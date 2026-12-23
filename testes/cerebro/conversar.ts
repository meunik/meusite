import { responder } from '@/cerebro'
import { memoriaVazia } from '@/cerebro/conversa/lembrar'
import type { Acao, Memoria } from '@/tipos/cerebro'
import { Cerebro, type Pedido } from './apoio'

type Estado = 'normal' | 'maximizada' | 'minimizada'
export interface Passo {
  texto: string
  chamadas: Pedido[]
  acoes: Acao[]
  sugestoes: string[]
  memoria: Memoria
}
export interface Conversa {
  passos: Passo[]
  /** Só o texto da última resposta. */
  ultimo: Passo
  janelas: Record<string, Estado>
  argumentos: Record<string, unknown>
  tema: string
}

/** Uma conversa inteira, com um `executarAcao` de mentira que guarda as janelas e o tema como o sistema guardaria. */
export async function conversar(mensagens: string[], inicio: { memoria?: Memoria; agora?: number; intervalo?: number } = {}): Promise<Conversa> {
  let memoria = inicio.memoria ?? memoriaVazia()
  let tema = 'seilaColor'
  let agora = inicio.agora ?? 1_000_000
  const janelas: Record<string, Estado> = { 'marcos-code': 'normal' }
  const argumentos: Record<string, unknown> = {}
  const passos: Passo[] = []
  for (const mensagem of mensagens) {
    const abertas = Object.entries(janelas).map(([app, estado]) => ({ id: app, app, titulo: app, estado, ativa: app === 'marcos-code' }))
    const r = await responder(mensagem, { memoria, agora, tema, janelas: abertas } as Parameters<typeof responder>[1])
    for (const acao of r.acoes) {
      if (acao.tipo === 'tema') tema = acao.id
      if (acao.tipo === 'abrir') {
        janelas[acao.app] = 'normal'
        argumentos[acao.app] = acao.args
      }
      if (acao.tipo === 'fechar') delete janelas[acao.alvo]
      if (acao.tipo === 'maximizar') janelas[acao.alvo] = 'maximizada'
      if (acao.tipo === 'minimizar') janelas[acao.alvo] = 'minimizada'
    }
    memoria = r.memoria
    agora += inicio.intervalo ?? 1000
    passos.push({ texto: Cerebro.falaEmTexto(r.fala), chamadas: r.chamadas as Pedido[], acoes: r.acoes, sugestoes: r.sugestoes, memoria })
  }
  return { passos, ultimo: passos[passos.length - 1], janelas, argumentos, tema }
}
