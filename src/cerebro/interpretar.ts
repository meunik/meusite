import type { Chamada, ContextoDoChat } from '@/tipos/cerebro'
import { lerComando } from './comandos'
import { lerPedidoDeArquivo } from './leitura/arquivos'
import { LIMITE_CHAMADAS, LIMITE_TEXTO } from './leitura/chamadas'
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
  const deArquivo = lerPedidoDeArquivo(bruto, contexto.arquivos.itens.map(({ nome }) => nome))
  if (deArquivo) return deArquivo
  const chamadas = reconhecerNome(bruto, lerSituacao(bruto, contexto) ?? lerMensagem(separarClausulas(bruto), contexto))
  return chamadas.slice(0, LIMITE_CHAMADAS)
}
