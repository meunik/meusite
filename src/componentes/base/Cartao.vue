<script setup lang="ts">
import { computed } from 'vue'

const { interativo, marca = 'div', espaco = 'medio' } = defineProps<{
  /** O cartão inteiro é clicável. Não ponha outro botão dentro. */
  interativo?: boolean
  marca?: string
  espaco?: 'nenhum' | 'medio' | 'grande'
}>()
const emit = defineEmits<{ click: [evento: Event] }>()
defineSlots<{ default?(): unknown; cabecalho?(): unknown; rodape?(): unknown }>()

const ESPACOS = { nenhum: '', medio: 'p-4 gap-3', grande: 'p-6 gap-4' }

const nativo = computed(() => marca === 'button' || marca === 'a')
const papel = computed(() => (interativo && !nativo.value ? { role: 'button', tabindex: 0 } : {}))

function acionar(evento: Event) {
  if (interativo) emit('click', evento)
}

/** `<button>` e `<a>` já fazem isto sozinhos. */
function aoTeclar(evento: KeyboardEvent) {
  if (!interativo || nativo.value || evento.target !== evento.currentTarget) return
  if (evento.key !== 'Enter' && evento.key !== ' ') return
  evento.preventDefault()
  acionar(evento)
}
</script>

<template>
  <component
    :is="marca"
    v-bind="papel"
    class="flex flex-col rounded-grande bg-cartao text-left"
    :class="[ESPACOS[espaco], interativo && 'transition-colors duration-(--duracao-rapida) hover:bg-hover']"
    @click="acionar"
    @keydown="aoTeclar"
  >
    <slot name="cabecalho" />
    <slot />
    <slot name="rodape" />
  </component>
</template>
