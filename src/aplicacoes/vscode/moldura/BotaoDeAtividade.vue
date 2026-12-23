<script setup lang="ts">
import Icone from '@/componentes/base/Icone.vue'

defineProps<{ nome: string; icone: string; ativo?: boolean }>()
</script>

<template>
  <button
    type="button"
    :aria-label="nome"
    :title="nome"
    class="flex h-12 w-full shrink-0 items-center justify-center border-l-2 transition-colors duration-(--duracao-rapida) -outline-offset-2 hover:text-icone-hover"
    :class="ativo ? 'border-destaque text-icone-ativo' : 'border-transparent text-icone-normal'"
  >
    <Icone :nome="icone" :tamanho="24" />
  </button>
</template>
