<script setup lang="ts">
import { useJanelasStore } from '@/stores/janelas'
import { useDeslizar } from './useDeslizar'

/** A barrinha embaixo do aplicativo: tocar ou deslizar para cima volta à tela inicial, com ele ainda aberto. */
const janelas = useJanelasStore()
const aoApertar = useDeslizar({ cima: janelas.irParaInicio })

/** Preso ao botão, o gesto continua valendo por cima de um site embutido. */
function apertar(evento: PointerEvent) {
  ;(evento.currentTarget as HTMLElement).setPointerCapture(evento.pointerId)
  aoApertar(evento)
}
</script>

<template>
  <button
    v-if="janelas.ativa"
    type="button"
    data-barra-de-gestos
    aria-label="Ir para a tela inicial"
    class="absolute bottom-0 left-1/2 z-(--z-barra) grid h-7 w-56 -translate-x-1/2 touch-none place-items-center"
    @pointerdown="apertar"
    @click="janelas.irParaInicio"
  >
    <span class="h-1.25 w-32 rounded-pilula bg-texto-titulo" />
  </button>
</template>
