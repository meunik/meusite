<script setup lang="ts">
import Icone from './Icone.vue'

/** Vazio, erro e "não carregou". As ações vão no slot. */
defineProps<{ icone?: string; titulo: string; texto?: string }>()
defineSlots<{ default?(): unknown }>()
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
    <Icone v-if="icone" :nome="icone" :tamanho="36" class="text-icone-normal" />
    <p class="text-medio font-semibold text-texto-titulo">{{ titulo }}</p>
    <p v-if="texto" class="max-w-[44ch] text-texto-secundario">{{ texto }}</p>
    <div v-if="$slots.default" class="flex flex-wrap justify-center gap-2">
      <slot />
    </div>
  </div>
</template>
