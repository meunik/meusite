import type { Chamada, ContextoDoChat } from '@/tipos/cerebro'
import type { ListaDeRepositorios } from '@/tipos/github'

const ESPERA_MAXIMA = 6000

/** A lista do GitHub, ou null se a busca falhar ou passar do prazo. Nunca rejeita. */
async function buscarComPrazo(buscar: () => Promise<ListaDeRepositorios>): Promise<ListaDeRepositorios | null> {
  let relogio: ReturnType<typeof setTimeout> | undefined
  const prazo = new Promise<null>((resolver) => {
    relogio = setTimeout(() => resolver(null), ESPERA_MAXIMA)
  })
  try {
    return await Promise.race([buscar(), prazo])
  } catch {
    return null
  } finally {
    clearTimeout(relogio)
  }
}

/** Só a resposta que lista os repositórios espera por eles; sem a lista, a fala diz que não a tem. */
export async function esperarRepositorios(chamadas: readonly Chamada[], contexto: ContextoDoChat): Promise<ContextoDoChat> {
  const depende = chamadas.some((ch) => ch.ferramenta === 'listar_repositorios')
  if (!depende || !contexto.carregarRepositorios || contexto.repositorios?.estado === 'ok') return contexto
  const repositorios = await buscarComPrazo(contexto.carregarRepositorios)
  return repositorios ? { ...contexto, repositorios } : contexto
}
