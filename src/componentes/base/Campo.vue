<script setup lang="ts">
import { useId, useTemplateRef } from 'vue'
import Icone from './Icone.vue'

const { tipo = 'text', densidade = 'normal' } = defineProps<{
  rotulo: string
  icone?: string
  /** Texto de exemplo dentro do campo; com ele o rótulo fica só para leitor de tela. */
  dica?: string
  tipo?: 'text' | 'search'
  maximo?: number
  densidade?: 'compacta' | 'normal'
}>()
const emit = defineEmits<{ enviar: []; cancelar: [] }>()
defineSlots<{ depois?(): unknown }>()
const valor = defineModel<string>({ required: true })

const DENSIDADES = {
  normal: { caixa: 'min-h-9 gap-2 rounded-medio px-3', entrada: 'py-1.5' },
  compacta: { caixa: 'min-h-6 gap-1.5 rounded-pequeno px-1.5 text-pequeno', entrada: '' }
}

const id = useId()
const entrada = useTemplateRef<HTMLInputElement>('entrada')

/** Enter e Esc que só fecham a sugestão do teclado (acentos, asiáticos) não contam. */
function aoTeclar(evento: KeyboardEvent) {
  if (evento.isComposing) return
  if (evento.key === 'Enter') emit('enviar')
  if (evento.key === 'Escape') emit('cancelar')
}

defineExpose({
  focar: () => entrada.value?.focus(),
  /** Põe o cursor no campo com as primeiras `quantas` letras selecionadas. */
  selecionar: (quantas: number) => {
    entrada.value?.focus()
    entrada.value?.setSelectionRange(0, quantas)
  }
})
</script>

<template>
  <div class="flex flex-col gap-1">
    <label :for="id" class="text-mini text-texto-secundario" :class="{ 'so-leitores': dica }">{{ rotulo }}</label>
    <div
      class="flex items-center bg-campo text-texto-principal teclado:focus-within:outline-2 teclado:focus-within:outline-foco"
      :class="DENSIDADES[densidade].caixa"
    >
      <Icone v-if="icone" :nome="icone" class="text-icone-normal" />
      <input
        :id="id"
        ref="entrada"
        v-model="valor"
        :type="tipo"
        :placeholder="dica"
        :maxlength="maximo"
        class="min-w-0 flex-1 bg-transparent focus-visible:outline-0"
        :class="DENSIDADES[densidade].entrada"
        autocomplete="off"
        @keydown="aoTeclar"
      />
      <slot name="depois" />
    </div>
  </div>
</template>
