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

// Altura útil de uma folha A4 (297mm − 2×14mm de margem) em px @96dpi, com folga.
const ALTURA_UTIL_PX = 1000
const escala = ref(1)
const conteudoEl = ref<HTMLElement | null>(null)

/** Reduz a escala (e alarga proporcionalmente) até o conteúdo caber em UMA página. */
async function ajustar() {
  escala.value = 1
  await nextTick()
  const el = conteudoEl.value
  if (!el) return

  let e = 1
  for (let i = 0; i < 4; i++) {
    // altura renderizada com a escala/largura atuais
    const alturaEfetiva = el.scrollHeight * e
    if (alturaEfetiva <= ALTURA_UTIL_PX) break
    const novo = Math.max(0.5, (e * ALTURA_UTIL_PX) / alturaEfetiva)
    if (Math.abs(novo - e) < 0.005) {
      e = novo
      break
    }
    e = novo
    escala.value = e
    await nextTick()
  }
  escala.value = e
}

onMounted(() => {
  ajustar()
  // refaz quando as fontes carregarem (muda a métrica do texto)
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
    <div
      ref="conteudoEl"
      class="folha-conteudo"
      :style="{ transform: `scale(${escala})`, width: `${100 / escala}%` }"
    >
      <component :is="mapa[props.layout] || LayoutClassico" :dados="dados" />
    </div>
  </div>
</template>

<style scoped>
.folha {
  box-sizing: border-box;
  width: 210mm;
  height: 297mm;
  padding: 14mm;
  background: #fff;
  overflow: hidden;
}
.folha-conteudo {
  transform-origin: top left;
}
:deep(*) {
  box-sizing: border-box;
}

@media print {
  .folha {
    width: 210mm;
    height: 297mm;
    padding: 14mm;
    background: #fff;
    overflow: hidden;
  }
}
</style>
