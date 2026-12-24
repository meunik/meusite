<script setup lang="ts">
import type { DefinicaoDeCelular } from '@/tipos/sistema'

/** Dois aparelhos lado a lado: a tela inicial e um aplicativo aberto, com o material dele. */
defineProps<{ forma: DefinicaoDeCelular; aplicativo: Record<string, unknown> }>()
</script>

<template>
  <span class="absolute inset-0 flex justify-center gap-[8%] pt-[6%]">
    <span class="flex w-[34%] flex-col gap-1 rounded-t-grande bg-papel-1/35 px-1.5 pt-2 pb-1 shadow-leve">
      <span class="grid grid-cols-4 justify-items-center gap-1" :class="forma.comData ? 'mt-auto' : 'mb-auto'">
        <span v-for="icone in 8" :key="icone" class="size-2 bg-icone-normal" :class="forma.dockComFundo ? 'rounded-[2px]' : 'rounded-pilula'" />
      </span>
      <span class="flex justify-around rounded-pequeno p-0.5" :class="{ 'bg-barra vidro-barra': forma.dockComFundo }">
        <span v-for="icone in 4" :key="icone" class="size-2 bg-destaque" :class="forma.dockComFundo ? 'rounded-[2px]' : 'rounded-pilula'" />
      </span>
      <span v-if="forma.busca === 'campo'" class="h-1.5 rounded-pilula bg-menu" />
    </span>
    <span v-bind="aplicativo" class="flex w-[34%] flex-col gap-1 rounded-t-grande bg-janela px-2 pt-2 shadow-leve vidro">
      <span class="h-1 w-1/4 rounded-pilula bg-destaque" />
      <span class="rounded-pilula bg-texto-titulo" :class="forma.cabecalho === 'seta' ? 'h-1 w-1/2' : 'h-1.5 w-3/4'" />
      <span class="mt-1 h-1 rounded-pilula bg-texto-secundario" />
      <span class="h-1 w-2/3 rounded-pilula bg-texto-secundario" />
    </span>
  </span>
</template>
