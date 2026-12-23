<script setup lang="ts">
import type { Tela } from '../telas'

/** Miniatura na proporção da resolução e na escala da diagonal, para comparar os monitores. É só desenho. */
defineProps<{ tela: Tela }>()
</script>

<template>
  <div aria-hidden="true" class="flex w-full max-w-60 items-end" :style="{ aspectRatio: tela.caixa }">
    <div class="rounded-pequeno bg-icone-normal p-[3px]" :style="{ width: `${tela.largura}%`, aspectRatio: tela.proporcao }">
      <div class="flex size-full flex-col justify-end overflow-hidden rounded-[2px] bg-linear-140 from-papel-2 to-papel-1">
        <span class="h-[3px] bg-destaque" />
      </div>
    </div>
  </div>
</template>
