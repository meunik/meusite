import type { Chamada, ContextoDoChat } from '@/tipos/cerebro'
import { lerComando } from './comandos'
import { lerPedidoDeArquivo, pareceDaLista } from './leitura/arquivos'
import { LIMITE_CHAMADAS, LIMITE_TEXTO, chamada } from './leitura/chamadas'
import { lerMensagem, separarClausulas } from './leitura/mensagem'
import { lerSituacao } from './situacoes/ler'
import { reconhecerNome } from './situacoes/nomeDosDados'
import { completarContexto } from './validacao/contexto'

/** Só escolhe ferramentas do catálogo; nenhuma fala sai daqui. É a função que uma LLM substitui. */
export function interpretar(texto: unknown, contextoBruto?: ContextoDoChat | null): Chamada[] {
  const contexto = completarContexto(contextoBruto)
  const bruto = String(texto ?? '')
    .trim()
    .slice(0, LIMITE_TEXTO)
  if (bruto.startsWith('/')) return [lerComando(bruto)]
  const { itens } = contexto.arquivos
  const deArquivo = lerPedidoDeArquivo(bruto, itens.map(({ nome }) => nome), itens.map(({ pasta }) => pasta))
  if (deArquivo) return deArquivo
  const chamadas = reconhecerNome(bruto, lerSituacao(bruto, contexto) ?? lerMensagem(separarClausulas(bruto), contexto))
  const semResposta = chamadas.every(({ ferramenta }) => ferramenta === 'nao_entendi' || ferramenta === 'sem_informacao')
  if (semResposta && pareceDaLista(bruto)) return [chamada('listar_arquivos')]
  return chamadas.slice(0, LIMITE_CHAMADAS)
}
