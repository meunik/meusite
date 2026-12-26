<script setup lang="ts">
import { useTemplateRef } from 'vue'
import personagem from '@/abertura/personagem.svg?raw'
import { useDespedida } from '@/composables/useDespedida'

defineProps<{ texto?: string }>()

/** O mesmo desenho da abertura, sem o jogo. Entra e sai aos poucos; numa espera curta quase não chega a aparecer. */
const tela = useTemplateRef<HTMLElement>('tela')
useDespedida(tela, '--duracao-carregando')
</script>

<template>
  <div ref="tela" role="status" class="carregando flex flex-col items-center justify-center gap-3 p-4 text-center text-texto-secundario">
    <div class="pb-pequeno w-[72px] shrink-0" v-html="personagem" />
    <span :class="{ 'so-leitores': !texto }">{{ texto ?? 'Carregando' }}</span>
  </div>
</template>

<style scoped>
.carregando { animation: surgir var(--duracao-carregando) var(--ease-saida) backwards; }
@keyframes surgir { from { opacity: 0; } }
</style>
