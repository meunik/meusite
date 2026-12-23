<script setup lang="ts">
import Icone from './Icone.vue'

defineProps<{ texto?: string }>()
</script>

<template>
  <p role="status" class="flex items-center justify-center gap-2 text-texto-secundario">
    <Icone nome="lucide:loader-circle" :tamanho="18" class="animate-spin" />
    <span :class="{ 'so-leitores': !texto }">{{ texto ?? 'Carregando' }}</span>
  </p>
</template>
