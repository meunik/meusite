<script setup lang="ts">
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
</script>

<template>
  <div class="folha">
    <component :is="mapa[props.layout] || LayoutClassico" :dados="dados" />
  </div>
</template>

<style scoped>
.folha {
  box-sizing: border-box;
  width: 210mm;
  min-height: 297mm;
  padding: 14mm;
  background: #fff;
  overflow: hidden;
}
:deep(*) {
  box-sizing: border-box;
}

@media print {
  .folha {
    width: auto;
    min-height: 0;
    padding: 14mm;
    overflow: visible;
  }
}
</style>
