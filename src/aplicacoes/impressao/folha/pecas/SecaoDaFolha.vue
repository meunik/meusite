<script setup lang="ts">
import { computed, inject } from 'vue'
import { CHAVE_DAS_OCULTAS } from '../secoes'

/** Título e conteúdo. Com `id`, some quando o visitante desliga a seção. */
const { id } = defineProps<{ id?: string; titulo?: string }>()
defineSlots<{ default(): unknown }>()

const ocultas = inject(CHAVE_DAS_OCULTAS, undefined)
const visivel = computed(() => !id || !ocultas?.value.includes(id))
</script>

<template>
  <section v-if="visivel" class="fi-secao">
    <h2 v-if="titulo" class="fi-titulo">{{ titulo }}</h2>
    <slot />
  </section>
</template>
