<script setup lang="ts">
import Etiqueta from '@/componentes/base/Etiqueta.vue'
import Icone from '@/componentes/base/Icone.vue'
import { nomeDaTecnologia } from '@/dados/tecnologias'

/** Nunca mostra nível: os dados não trazem. */
const { tamanho = 20 } = defineProps<{ icones: string[]; soIcones?: boolean; tamanho?: number }>()
</script>

<template>
  <ul class="flex flex-wrap items-center" :class="soIcones ? 'gap-3' : 'gap-2'">
    <li v-for="icone in icones" :key="icone" class="flex" :title="soIcones ? nomeDaTecnologia(icone) : undefined">
      <Icone v-if="soIcones" :nome="icone" :tamanho="tamanho" :rotulo="nomeDaTecnologia(icone)" />
      <Etiqueta v-else :icone="icone">{{ nomeDaTecnologia(icone) }}</Etiqueta>
    </li>
  </ul>
</template>
