import { computed, nextTick, ref, type ComputedRef, type ShallowRef } from 'vue'
import { paiDe } from '../../arquivos/arvore'
import { useArquivosStore } from '../../stores/arquivos'
import type { Linha } from './linhas'

/** Teclado de árvore: só um item entra na ordem do Tab, e as setas andam pelos outros. Enter é o clique do botão. */
export function useTeclasDaArvore(linhas: ComputedRef<Linha[]>, raiz: Readonly<ShallowRef<HTMLElement | null>>) {
  const arquivos = useArquivosStore()
  const lembrado = ref<string | null>(null)

  const itens = computed(() => linhas.value.flatMap((linha) => (linha.tipo === 'item' ? [linha.item] : [])))
  const visiveis = computed(() => new Set(itens.value.map(({ caminho }) => caminho)))

  /** O item lembrado ou, se a pasta dele fechou, a pasta mais próxima que está na tela. */
  const noTab = computed(() => {
    for (let caminho = lembrado.value ?? arquivos.selecionado ?? ''; caminho; caminho = paiDe(caminho)) {
      if (visiveis.value.has(caminho)) return caminho
    }
    return itens.value[0]?.caminho ?? null
  })

  const botaoDe = (caminho: string) => raiz.value?.querySelector<HTMLElement>(`[data-caminho="${CSS.escape(caminho)}"]`) ?? null

  async function mostrar(caminho: string | null) {
    await nextTick()
    if (caminho) botaoDe(caminho)?.scrollIntoView({ block: 'nearest' })
  }

  function focar(caminho = noTab.value) {
    if (caminho) botaoDe(caminho)?.focus()
  }

  function destinoDaTecla(tecla: string, atual: number): string | undefined {
    const item = itens.value[atual]
    if (!item) return
    const aberta = item.tipo === 'pasta' && arquivos.abertas.has(item.caminho)
    switch (tecla) {
      case 'ArrowDown': return itens.value[atual + 1]?.caminho
      case 'ArrowUp': return itens.value[atual - 1]?.caminho
      case 'Home': return itens.value[0]?.caminho
      case 'End': return itens.value.at(-1)?.caminho
      case 'ArrowRight':
        if (aberta) return item.filhos?.length ? itens.value[atual + 1]?.caminho : undefined
        if (item.tipo === 'pasta') arquivos.alternar(item.caminho)
        return
      case 'ArrowLeft':
        if (!aberta) return paiDe(item.caminho) || undefined
        arquivos.alternar(item.caminho)
    }
  }

  function aoTeclar(evento: KeyboardEvent) {
    if (evento.ctrlKey || evento.altKey || evento.metaKey || evento.shiftKey) return
    if (!/^(Arrow(Up|Down|Left|Right)|Home|End)$/.test(evento.key)) return
    const caminho = (evento.target as HTMLElement).closest<HTMLElement>('[data-caminho]')?.dataset.caminho
    const atual = itens.value.findIndex((item) => item.caminho === caminho)
    if (atual < 0) return
    evento.preventDefault()
    const destino = destinoDaTecla(evento.key, atual)
    if (destino) focar(destino)
  }

  return { noTab, lembrar: (caminho: string) => { lembrado.value = caminho }, aoTeclar, focar, mostrar }
}
