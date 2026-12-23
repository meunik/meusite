import { fundos } from '@/sistema/fundos'
import { aplicacoes } from '@/sistema/registro'
import { temas } from '@/sistema/temas'
import { useConversaStore } from '@/stores/conversa'
import { useGithubStore } from '@/stores/github'
import { useJanelasStore } from '@/stores/janelas'
import { usePreferenciasStore } from '@/stores/preferencias'
import type { ContextoDoChat } from '@/tipos/cerebro'
import type { ListaDeRepositorios } from '@/tipos/github'

const FALAS_NO_HISTORICO = 6

function repositorios(): ListaDeRepositorios {
  const { estado, itens, erro } = useGithubStore()
  return { estado, itens, erro }
}

async function carregarRepositorios(): Promise<ListaDeRepositorios> {
  await useGithubStore().buscarRepositorios()
  return repositorios()
}

/** O retrato do sistema e da conversa que acompanha cada mensagem até o cérebro. */
export function montarContexto(): ContextoDoChat {
  const conversa = useConversaStore()
  const preferencias = usePreferenciasStore()
  return {
    janelas: useJanelasStore().retratos,
    tema: preferencias.tema,
    temas: [...temas],
    fundo: preferencias.fundo,
    fundos: [...fundos],
    apps: aplicacoes.map(({ id }) => id),
    repositorios: repositorios(),
    carregarRepositorios,
    historico: conversa.historico(FALAS_NO_HISTORICO),
    memoria: conversa.memoria,
    agora: Date.now()
  }
}
