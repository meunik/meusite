<script setup lang="ts">
import Icone from './Icone.vue'

defineProps<{ rotulo: string }>()
const marcada = defineModel<boolean>({ required: true })
</script>

<template>
  <label class="inline-flex min-h-7 cursor-pointer items-center gap-2 text-texto-principal hover:text-texto-titulo">
    <span class="relative grid size-5 shrink-0 place-items-center">
      <input
        v-model="marcada"
        type="checkbox"
        class="peer size-full cursor-pointer appearance-none rounded-pequeno bg-campo transition-colors duration-(--duracao-rapida) checked:bg-primario"
      />
      <Icone
        nome="lucide:check"
        :tamanho="14"
        class="pointer-events-none absolute text-primario-texto opacity-0 peer-checked:opacity-100"
      />
    </span>
    {{ rotulo }}
  </label>
</template>
