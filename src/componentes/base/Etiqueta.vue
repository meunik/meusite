<script setup lang="ts">
import Icone from './Icone.vue'

const { tom = 'neutro' } = defineProps<{
  tom?: 'neutro' | 'destaque' | 'aviso'
  icone?: string
  /** Vira `<button>`: sugestões do chat, tecnologias que abrem algo. */
  clicavel?: boolean
}>()
const emit = defineEmits<{ click: [evento: MouseEvent] }>()
defineSlots<{ default?(): unknown }>()

const TONS = {
  neutro: 'bg-campo text-texto-principal',
  destaque: 'bg-ativo text-destaque-claro claro:text-destaque-escuro',
  aviso: 'bg-campo text-aviso'
}
</script>

<template>
  <component
    :is="clicavel ? 'button' : 'span'"
    :type="clicavel ? 'button' : undefined"
    class="inline-flex min-h-6 items-center gap-1.5 rounded-pilula px-2.5 py-0.5 text-left text-mini"
    :class="[TONS[tom], clicavel && 'transition-colors duration-(--duracao-rapida) hover:bg-hover hover:text-texto-titulo']"
    @click="emit('click', $event)"
  >
    <Icone v-if="icone" :nome="icone" :tamanho="14" />
    <slot />
  </component>
</template>
