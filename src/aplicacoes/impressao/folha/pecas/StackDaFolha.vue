<script setup lang="ts">
import { nomeDaTecnologia } from '@/dados/tecnologias'
import type { EstiloDeStack } from '../secoes'

/** As tecnologias de uma experiência ou de um projeto, por escrito: no papel não há ícone. */
defineProps<{ icones: string[]; estilo?: EstiloDeStack }>()
</script>

<template>
  <p v-if="icones.length" class="fi-stack">
    {{ estilo?.rotulo }}{{ icones.map(nomeDaTecnologia).join(estilo?.separador ?? ' · ') }}
  </p>
</template>
