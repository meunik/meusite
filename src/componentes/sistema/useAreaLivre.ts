import { onBeforeUnmount, onMounted } from 'vue'
import type { Ref } from 'vue'
import { useJanelasStore } from '@/stores/janelas'

/** Mede a célula do meio, que é onde as janelas vivem, e conta à store cada vez que ela muda. */
export function useAreaLivre(elemento: Readonly<Ref<HTMLElement | null>>): void {
  const janelas = useJanelasStore()
  let observador: ResizeObserver | undefined

  function medir() {
    if (elemento.value) janelas.definirArea({ largura: elemento.value.clientWidth, altura: elemento.value.clientHeight })
  }

  onMounted(() => {
    medir()
    observador = new ResizeObserver(medir)
    if (elemento.value) observador.observe(elemento.value)
  })
  onBeforeUnmount(() => observador?.disconnect())
}
