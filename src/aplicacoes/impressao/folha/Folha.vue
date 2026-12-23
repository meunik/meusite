<script setup lang="ts">
import { computed, provide, type Component } from 'vue'
import './folha.css'
import Classico from './layouts/Classico.vue'
import Compacto from './layouts/Compacto.vue'
import DuasColunas from './layouts/DuasColunas.vue'
import LinhaDoTempo from './layouts/LinhaDoTempo.vue'
import Minimalista from './layouts/Minimalista.vue'
import Moderno from './layouts/Moderno.vue'
import { CHAVE_DAS_OCULTAS } from './secoes'

/** A folha A4: o conteúdo é o mesmo nos seis modelos, muda o arranjo e a classe. Não depende do tema. */
const { layout, ocultar, zoom = 1 } = defineProps<{ layout: string; ocultar: string[]; zoom?: number }>()

const LAYOUTS = new Map<string, Component>([
  ['classico', Classico],
  ['compacto', Compacto],
  ['duas-colunas', DuasColunas],
  ['timeline', LinhaDoTempo],
  ['moderno', Moderno],
  ['minimalista', Minimalista]
])

provide(CHAVE_DAS_OCULTAS, computed(() => ocultar))
</script>

<template>
  <div class="fi-folha" :class="`fi-${layout}`" lang="pt-BR">
    <div class="fi-conteudo" :style="{ zoom }"><component :is="LAYOUTS.get(layout)" /></div>
  </div>
</template>
