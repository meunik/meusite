import { computed, type ComputedRef, type Ref } from 'vue'
import { useGithubStore } from '@/stores/github'
import { achatar, paiDe } from '../../arquivos/arvore'
import { useArquivosStore } from '../../stores/arquivos'
import { PASTA_DO_GITHUB, type ItemDaArvore } from '../../tipos'

export type TipoDeItem = ItemDaArvore['tipo']

/** O que a árvore desenha, de cima para baixo: itens, o campo do nome novo e a situação do GitHub. */
export type Linha =
  | { tipo: 'item'; chave: string; nivel: number; item: ItemDaArvore }
  | { tipo: 'novo'; chave: string; nivel: number; novo: TipoDeItem }
  | { tipo: 'github'; chave: string; nivel: number }

export function useLinhas(criando: Ref<TipoDeItem | null>): ComputedRef<Linha[]> {
  const arquivos = useArquivosStore()
  const github = useGithubStore()

  return computed(() => {
    const linhas = achatar(arquivos.arvore, arquivos.abertas).map(({ item, nivel }): Linha => ({ tipo: 'item', chave: item.caminho, nivel, item }))

    const depoisDaPasta = (caminho: string, linha: (nivel: number) => Linha) => {
      const onde = linhas.findIndex(({ chave }) => chave === caminho)
      if (onde >= 0) linhas.splice(onde + 1, 0, linha((linhas[onde]?.nivel ?? 0) + 1))
      else if (!caminho) linhas.unshift(linha(0))
    }

    const semRepositorios = github.estado !== 'ok' || !github.itens.length
    if (semRepositorios && arquivos.abertas.has(PASTA_DO_GITHUB) && arquivos.abertas.has(paiDe(PASTA_DO_GITHUB))) {
      depoisDaPasta(PASTA_DO_GITHUB, (nivel) => ({ tipo: 'github', chave: ':github', nivel }))
    }
    const novo = criando.value
    if (novo) depoisDaPasta(arquivos.destino, (nivel) => ({ tipo: 'novo', chave: ':novo', nivel, novo }))
    return linhas
  })
}
