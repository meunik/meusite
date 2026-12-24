<script setup lang="ts">
import { ref, watch } from 'vue'
import Icone from '@/componentes/base/Icone.vue'
import type { DefinicaoApp } from '@/tipos/aplicacoes'

/** Desenho de um aplicativo: ícone, ou a imagem dele sobre fundo claro (que cai no genérico se não carregar). */
const { app, tamanho = 24 } = defineProps<{ app: Pick<DefinicaoApp, 'icone' | 'imagem'>; tamanho?: number }>()

const falhou = ref(false)
watch(() => app.icone, () => { falhou.value = false })
</script>

<template>
  <img
    v-if="app.imagem && !falhou"
    :src="app.icone"
    :width="tamanho"
    :height="tamanho"
    :style="{ width: `${tamanho}px`, height: `${tamanho}px` }"
    class="shrink-0 rounded-pequeno bg-imagem object-contain p-0.5"
    alt=""
    draggable="false"
    @error="falhou = true"
  />
  <Icone v-else :nome="app.imagem ? 'app:aplicacao' : app.icone" :tamanho="tamanho" />
</template>
