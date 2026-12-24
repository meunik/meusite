import type { Chamada, ContextoDoChat } from '@/tipos/cerebro'
import { chaveDoNome } from '@/utilitarios/arquivoSalvo'
import { falaDeArquivo } from './leitura/arquivos'
import { comPrazo } from './repositorios'

/** A lista vem antes da leitura: é por ela que se reconhece o nome de um arquivo na frase. */
export async function comListaDeArquivos(mensagem: string, contexto: ContextoDoChat): Promise<ContextoDoChat> {
  if (!contexto.carregarArquivos || !falaDeArquivo(mensagem)) return contexto
  return { ...contexto, arquivos: (await comPrazo(contexto.carregarArquivos)) ?? undefined }
}

/** O texto só é buscado para quem pediu para ler. */
export async function comTextosDosArquivos(chamadas: readonly Chamada[], contexto: ContextoDoChat): Promise<ContextoDoChat> {
  const { arquivos, lerArquivo } = contexto
  const pedidos = chamadas.filter((ch) => ch.ferramenta === 'ler_arquivos').flatMap((ch) => ch.parametros.nomes as string[])
  if (!arquivos || !lerArquivo || !pedidos.length) return contexto
  const alvos = arquivos.itens.filter(({ nome }) => pedidos.some((pedido) => chaveDoNome(pedido) === chaveDoNome(nome)))
  const lidos = await Promise.all(alvos.map(async ({ nome }) => [chaveDoNome(nome), await comPrazo(() => lerArquivo(nome))] as const))
  return { ...contexto, arquivos: { ...arquivos, textos: Object.fromEntries(lidos.filter(([, texto]) => texto !== null)) as Record<string, string> } }
}
