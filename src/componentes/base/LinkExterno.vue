<script setup lang="ts">
import { computed } from 'vue'
import { enderecoSeguro } from '@/utilitarios/endereco'

/** Único jeito de pôr um link no texto. Endereço recusado vira texto comum. */
const { endereco, tom = 'normal' } = defineProps<{
  endereco: string
  rotulo?: string
  /** `cartao`: rosa com contraste sobre `bg-cartao` e `bg-secundario`. `herdado`: a cor do texto em volta. */
  tom?: 'normal' | 'cartao' | 'herdado'
}>()
defineSlots<{ default?(): unknown }>()

const TONS = {
  normal: 'text-texto-destaque',
  cartao: 'text-destaque-claro claro:text-destaque-escuro',
  herdado: 'text-inherit'
}

const seguro = computed(() => enderecoSeguro(endereco))
</script>

<template>
  <a
    v-if="seguro"
    :href="seguro"
    target="_blank"
    rel="noopener noreferrer"
    class="wrap-anywhere rounded-pequeno underline decoration-1 underline-offset-3 hover:decoration-2"
    :class="TONS[tom]"
  >
    <slot>{{ rotulo ?? endereco }}</slot>
  </a>
  <span v-else><slot>{{ rotulo ?? endereco }}</slot></span>
</template>
