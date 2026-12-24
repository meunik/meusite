import { onBeforeUnmount, onMounted, readonly, ref } from 'vue'
import type { Ref } from 'vue'

/** A mesma largura de `@min-[640px]`, onde a lista passa a caber ao lado da página. */
const DUAS_COLUNAS = 640

export function useUmaColuna(raiz: Readonly<Ref<HTMLElement | null>>): Readonly<Ref<boolean>> {
  const umaColuna = ref(false)
  let observador: ResizeObserver | undefined
  const medir = () => { umaColuna.value = Boolean(raiz.value && raiz.value.clientWidth < DUAS_COLUNAS) }

  onMounted(() => {
    medir()
    observador = new ResizeObserver(medir)
    if (raiz.value) observador.observe(raiz.value)
  })
  onBeforeUnmount(() => observador?.disconnect())
  return readonly(umaColuna)
}
