import type { ItemDaArvore } from '../tipos'

/** Contas puras sobre a árvore. O caminho é a identidade; maiúscula não separa dois itens. */

export const chaveDe = (caminho: string) => caminho.toLowerCase()
export const nomeDe = (caminho: string) => caminho.slice(caminho.lastIndexOf('/') + 1)
/** `''` é a raiz. */
export const paiDe = (caminho: string) => caminho.slice(0, Math.max(0, caminho.lastIndexOf('/')))
export const juntar = (pasta: string, nome: string) => (pasta ? `${pasta}/${nome}` : nome)

export const pasta = (caminho: string): ItemDaArvore => ({ caminho, nome: nomeDe(caminho), tipo: 'pasta' })

/** Da mais de fora para a mais de dentro, sem a raiz. */
export function pastasAte(caminho: string): string[] {
  const partes = caminho.split('/').slice(0, -1)
  return partes.map((_, i) => partes.slice(0, i + 1).join('/'))
}

/** Como no VSCode: pastas primeiro, cada grupo em ordem alfabética. */
function comparar(a: ItemDaArvore, b: ItemDaArvore): number {
  if (a.tipo !== b.tipo) return a.tipo === 'pasta' ? -1 : 1
  return a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base', numeric: true })
}

/** Da lista solta para a árvore. Pasta que só aparece no caminho nasce sozinha; caminho repetido fica com o primeiro. */
export function montarArvore(soltos: readonly ItemDaArvore[]): ItemDaArvore[] {
  const raiz: ItemDaArvore[] = []
  const porChave = new Map<string, ItemDaArvore>()

  function por(solto: ItemDaArvore): ItemDaArvore {
    const existente = porChave.get(chaveDe(solto.caminho))
    if (existente) return existente
    const item = solto.tipo === 'pasta' ? { ...solto, filhos: [] } : { ...solto }
    porChave.set(chaveDe(item.caminho), item)
    const pai = paiDe(item.caminho)
    const irmaos = pai ? por(pasta(pai)).filhos : raiz
    irmaos?.push(item)
    return item
  }

  soltos.forEach(por)
  const ordenar = (itens: ItemDaArvore[]) => {
    itens.sort(comparar).forEach((item) => item.filhos && ordenar(item.filhos))
  }
  ordenar(raiz)
  return raiz
}

/** Todos os itens, na ordem da tela, com o nível de cada um. Com `abertas`, pula o que está em pasta fechada. */
export function achatar(itens: readonly ItemDaArvore[], abertas?: ReadonlySet<string>, nivel = 0): { item: ItemDaArvore; nivel: number }[] {
  return itens.flatMap((item) => [
    { item, nivel },
    ...(item.filhos && (!abertas || abertas.has(item.caminho)) ? achatar(item.filhos, abertas, nivel + 1) : [])
  ])
}
