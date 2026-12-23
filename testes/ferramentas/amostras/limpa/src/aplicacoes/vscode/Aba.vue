<script setup lang="ts">
defineProps<{ nome: string }>()
</script>

<template>
  <div class="border-t border-borda-principal">{{ nome }}</div>
</template>
