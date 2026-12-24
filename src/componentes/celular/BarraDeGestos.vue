<script setup lang="ts">
import { useAbertosStore } from '@/stores/abertos'
import { useJanelasStore } from '@/stores/janelas'
import { useGestoDaBarrinha } from './useGestoDaBarrinha'

/**
 * A barrinha do pé da tela. Para cima volta ao início; parando no meio, mostra os aplicativos abertos; de lado, troca
 * de aplicativo. A faixa toda serve ao dedo; o botão do meio é o que o toque e o teclado usam.
 */
const janelas = useJanelasStore()
const abertos = useAbertosStore()
const aoApertar = useGestoDaBarrinha()

/** Preso à faixa, o gesto continua valendo por cima de um site embutido. */
function apertar(evento: PointerEvent) {
  ;(evento.currentTarget as HTMLElement).setPointerCapture(evento.pointerId)
  aoApertar(evento)
}
function aoTocar() {
  if (abertos.aberta) abertos.sair(null)
  else if (janelas.ativa) janelas.irParaInicio()
  else abertos.irParaPrimeiraTela()
}
</script>

<template>
  <div class="absolute inset-x-0 bottom-0 z-(--z-barra) grid h-7 touch-none place-items-center" @pointerdown="apertar" @click="aoTocar">
    <button type="button" data-barra-de-gestos aria-label="Ir para a tela inicial" class="grid h-full w-40 place-items-center">
      <span class="h-1 w-28 rounded-pilula" :class="janelas.ativa && !abertos.emUso ? 'bg-texto-titulo' : 'bg-texto-sobre-papel'" />
    </button>
  </div>
</template>
