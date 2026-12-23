<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useJanelasStore } from '@/stores/janelas'
import Janela from './Janela.vue'
import { useFocoDaCamada } from './useFocoDaCamada'

/**
 * Desenha na ordem de abertura, nunca na de empilhamento. Não corta o que passa da beirada: a janela que
 * minimiza voa até o item da barra. O ponteiro atravessa a camada e chega aos ícones que ficam por baixo.
 */
const store = useJanelasStore()
const camada = useTemplateRef<HTMLElement>('camada')
useFocoDaCamada(camada)
</script>

<template>
  <main
    ref="camada"
    tabindex="-1"
    aria-label="Janelas abertas"
    class="pointer-events-none relative isolate z-(--z-janelas) size-full focus-visible:-outline-offset-2"
  >
    <Janela v-for="janela in store.janelas" :key="janela.id" :janela="janela" />
  </main>
</template>
