<script setup lang="ts">
import Etiqueta from '@/componentes/base/Etiqueta.vue'

/** Frases prontas: clicar envia como se o visitante tivesse digitado. */
defineProps<{ frases: string[] }>()
const emit = defineEmits<{ escolher: [frase: string] }>()

/** O traço de terminal por cima da etiqueta comum. */
const TERMINAL = [
  'min-h-7.5! rounded-pequeno! border border-borda-secundaria bg-transparent! py-1! text-pequeno/[1.4]! text-terminal-texto!',
  'hover:border-borda-destaque hover:bg-linha-ativa! hover:text-texto-titulo! max-md:min-h-10!'
]
</script>

<template>
  <div class="mt-4 flex flex-wrap gap-2" role="group" aria-label="Sugestões">
    <Etiqueta v-for="frase in frases" :key="frase" clicavel :class="TERMINAL" @click="emit('escolher', frase)">{{ frase }}</Etiqueta>
  </div>
</template>
