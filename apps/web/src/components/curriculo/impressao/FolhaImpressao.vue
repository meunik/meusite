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

// Altura de UMA folha A4 em px @96dpi (297mm ≈ 1122.5).
const A4_PX = 1123
const escala = ref(1)
const conteudoEl = ref<HTMLElement | null>(null)

/**
 * Mede a altura natural do conteúdo (escala 1). Se passa de uma página, calcula
 * um único fator de escala para caber. A folha inteira (padding incluso) é
 * escalada junto, e `width`/`height` crescem por 1/e para que, depois de
 * escalado, o conteúdo preencha a folha (faixas/barras full-bleed até a borda).
 */
async function ajustar() {
  escala.value = 1
  await nextTick()
  const el = conteudoEl.value
  if (!el) return
  const raiz = (el.firstElementChild as HTMLElement | null) ?? el
  const natural = raiz.scrollHeight
  escala.value = natural <= A4_PX ? 1 : Math.max(0.5, A4_PX / natural)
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
  padding: 12mm;
  background: #fff;
  transform: scale(var(--e, 1));
  transform-origin: top left;
  width: calc(100% / var(--e, 1));
  height: calc(100% / var(--e, 1));
}
:deep(*) {
  box-sizing: border-box;
}
</style>
