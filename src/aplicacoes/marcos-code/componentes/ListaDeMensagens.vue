<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import type { Turno } from '@/stores/conversa'
import Abertura from './Abertura.vue'
import Mensagem from './Mensagem.vue'

const { turnos } = defineProps<{ turnos: Turno[] }>()
const emit = defineEmits<{ sugerir: [frase: string]; clicarNoFundo: [] }>()

const elemento = useTemplateRef<HTMLElement>('elemento')

/** Só a última resposta oferece sugestões, e só enquanto nenhuma outra está a caminho. */
const comSugestoes = computed(() => {
  if (turnos.some(({ etapa }) => etapa === 'pensando' || etapa === 'surgindo')) return null
  return turnos.findLast(({ etapa }) => etapa === 'pronto')?.id ?? null
})

/** Como num terminal: clicar no vazio volta para o campo, sem atrapalhar quem seleciona texto. */
function aoClicar(evento: MouseEvent) {
  const emAlgo = evento.target instanceof Element && evento.target.closest('a, button')
  if (!emAlgo && !window.getSelection()?.toString()) emit('clicarNoFundo')
}

defineExpose({ elemento })
</script>

<template>
  <div
    ref="elemento"
    class="rolagem min-h-0 flex-1 overflow-x-hidden px-3 pt-3 pb-4 wrap-anywhere [overflow-anchor:none] focus-visible:-outline-offset-2 @min-[520px]:px-4 @min-[520px]:pt-4 @min-[520px]:pb-6"
    role="region"
    aria-label="Conversa"
    tabindex="0"
    @click="aoClicar"
  >
    <Abertura @sugerir="emit('sugerir', $event)" />
    <Mensagem
      v-for="turno in turnos"
      :key="turno.id"
      :turno="turno"
      :com-sugestoes="turno.id === comSugestoes"
      @sugerir="emit('sugerir', $event)"
    />
  </div>
</template>
