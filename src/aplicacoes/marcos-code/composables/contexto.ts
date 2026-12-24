import { pedirArquivo, pedirLista } from '@/servicos/arquivos'
import { fundos } from '@/sistema/fundos'
import { aplicacoes } from '@/sistema/registro'
import { temas } from '@/sistema/temas'
import { useConversaStore } from '@/stores/conversa'
import { useGithubStore } from '@/stores/github'
import { useJanelasStore } from '@/stores/janelas'
import { usePreferenciasStore } from '@/stores/preferencias'
import type { ArquivosDoChat, ContextoDoChat } from '@/tipos/cerebro'
import type { ListaDeRepositorios } from '@/tipos/github'
import type { RetratoDeJanela } from '@/tipos/sistema'

const FALAS_NO_HISTORICO = 6

function repositorios(): ListaDeRepositorios {
  const { estado, itens, erro } = useGithubStore()
  return { estado, itens, erro }
}

async function carregarRepositorios(): Promise<ListaDeRepositorios> {
  await useGithubStore().buscarRepositorios()
  return repositorios()
}

async function carregarArquivos(): Promise<ArquivosDoChat> {
  const { arquivos, agora } = await pedirLista()
  return { estado: 'ok', agora, itens: arquivos, textos: {} }
}
const lerArquivo = async (nome: string) => (await pedirArquivo(nome)).arquivo.conteudo

/** Com o setup à mostra em Configurações, "fecha o setup" e "fecha as configurações" falam da mesma janela: o chat vê as duas. */
function comPartes(janela: RetratoDeJanela): RetratoDeJanela[] {
  return janela.parte ? [{ ...janela, ativa: false }, { ...janela, app: janela.parte }] : [janela]
}

/** O retrato do sistema e da conversa que acompanha cada mensagem até o cérebro. */
export function montarContexto(): ContextoDoChat {
  const conversa = useConversaStore()
  const preferencias = usePreferenciasStore()
  return {
    janelas: useJanelasStore().retratos.flatMap(comPartes),
    tema: preferencias.tema,
    temas: [...temas],
    fundo: preferencias.fundo,
    fundos: [...fundos],
    apps: aplicacoes.map(({ id }) => id),
    repositorios: repositorios(),
    carregarRepositorios,
    carregarArquivos,
    lerArquivo,
    historico: conversa.historico(FALAS_NO_HISTORICO),
    memoria: conversa.memoria,
    agora: Date.now()
  }
}
