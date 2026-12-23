<script setup lang="ts">
import { boasVindas } from '@/cerebro'
import Fala from './Fala.vue'
import Letreiro from './Letreiro.vue'
import Sugestoes from './Sugestoes.vue'

const emit = defineEmits<{ sugerir: [frase: string] }>()
const { fala, sugestoes } = boasVindas()
</script>

<template>
  <div class="rounded-medio border border-borda-destaque p-4 @min-[520px]:px-6 @min-[520px]:py-5 [&_h3]:text-medio/[1.6]">
    <Letreiro class="mb-5" />
    <Fala :blocos="fala" />
    <Sugestoes :frases="sugestoes" @escolher="emit('sugerir', $event)" />
  </div>
</template>
