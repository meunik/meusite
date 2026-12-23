<script setup lang="ts">
import type { Experiencia } from '@/tipos/dominio'

/** Cargo, empresa e período: a única parte da experiência que muda de um modelo para outro. */
export type Arranjo = 'juntos' | 'corrido' | 'empilhado' | 'periodo-antes' | 'periodo-ao-lado'

defineProps<{ experiencia: Experiencia; arranjo: Arranjo }>()
</script>

<template>
  <p v-if="arranjo === 'corrido'">
    <strong>{{ experiencia.cargo }}</strong> · {{ experiencia.empresa }}<span class="fi-meta"> — {{ experiencia.periodo }}</span>
  </p>
  <template v-else-if="arranjo === 'juntos'">
    <p class="fi-forte">{{ experiencia.cargo }} — {{ experiencia.empresa }}</p>
    <p class="fi-periodo">{{ experiencia.periodo }}</p>
  </template>
  <template v-else>
    <p v-if="arranjo === 'periodo-antes'" class="fi-periodo">{{ experiencia.periodo }}</p>
    <div class="fi-exp__topo">
      <p class="fi-forte">{{ experiencia.cargo }}</p>
      <p v-if="arranjo === 'periodo-ao-lado'" class="fi-periodo">{{ experiencia.periodo }}</p>
    </div>
    <p class="fi-empresa">{{ experiencia.empresa }}</p>
    <p v-if="arranjo === 'empilhado'" class="fi-periodo">{{ experiencia.periodo }}</p>
  </template>
</template>
