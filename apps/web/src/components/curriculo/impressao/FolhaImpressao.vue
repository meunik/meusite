<script setup lang="ts">
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import type { Curriculo } from '@/types/dominio'
import LayoutClassico from './layouts/LayoutClassico.vue'
import LayoutCompacto from './layouts/LayoutCompacto.vue'
import LayoutDuasColunas from './layouts/LayoutDuasColunas.vue'
import LayoutTimeline from './layouts/LayoutTimeline.vue'
import LayoutModerno from './layouts/LayoutModerno.vue'
import LayoutMinimalista from './layouts/LayoutMinimalista.vue'

const props = defineProps<{ layout: string; dados: Curriculo }>()

const mapa: Record<string, any> = {
  classico: LayoutClassico,
  compacto: LayoutCompacto,
  'duas-colunas': LayoutDuasColunas,
  timeline: LayoutTimeline,
  moderno: LayoutModerno,
  minimalista: LayoutMinimalista,
}

// Área de conteúdo útil de uma folha A4 @96dpi: 297mm − 2×9mm de margem ≈ 1054px.
// Um teto um tico menor evita qualquer transbordo para uma 2ª página.
const AREA_UTIL_PX = 1050
const escala = ref(1)
const conteudoEl = ref<HTMLElement | null>(null)

/** Mede a altura natural do conteúdo (zoom 1). Se passar da área útil, calcula
 *  um único fator de zoom para caber. O `zoom` encolhe conteúdo E margens juntos
 *  (margens de cima e de baixo continuam iguais), sem sobra na lateral. */
async function ajustar() {
  escala.value = 1
  await nextTick()
  const el = conteudoEl.value
  if (!el) return
  const raiz = (el.firstElementChild as HTMLElement | null) ?? el
  // `offsetHeight` = altura de layout do próprio bloco; não é afetada por
  // transform/zoom de ancestrais (cada preview escala diferente) nem inflada
  // por pseudo-elementos decorativos posicionados fora do fluxo.
  const natural = raiz.offsetHeight
  escala.value = natural <= AREA_UTIL_PX ? 1 : Math.max(0.45, AREA_UTIL_PX / natural)
}

onMounted(() => {
  ajustar()
  const fonts = (document as any).fonts
  if (fonts?.ready?.then) fonts.ready.then(() => ajustar())
})
watch(() => [props.layout, props.dados], () => ajustar())

let aoRedimensionar: (() => void) | null = null
onMounted(() => {
  aoRedimensionar = () => ajustar()
  window.addEventListener('resize', aoRedimensionar)
})
onBeforeUnmount(() => {
  if (aoRedimensionar) window.removeEventListener('resize', aoRedimensionar)
})
</script>

<template>
  <div class="folha">
    <div ref="conteudoEl" class="folha-conteudo" :style="{ '--e': escala }">
      <component :is="mapa[props.layout] || LayoutClassico" :dados="dados" />
    </div>
  </div>
</template>

<style scoped>
.folha {
  box-sizing: border-box;
  width: 210mm;
  height: 297mm;
  background: #fff;
  overflow: hidden;
}
.folha-conteudo {
  box-sizing: border-box;
  /* margem de cima = margem de baixo (o padding inferior fecha a folha) */
  padding: 9mm 12mm;
  background: #fff;
  zoom: var(--e, 1);
}
:deep(*) {
  box-sizing: border-box;
}
</style>
