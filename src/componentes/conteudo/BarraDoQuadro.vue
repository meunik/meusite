<script setup lang="ts">
import { useTemplateRef } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import LinkExterno from '@/componentes/base/LinkExterno.vue'

/** Interno: a barra de endereço do `QuadroExterno`. Estreita, o endereço ocupa a primeira linha. */
defineProps<{ endereco: string }>()
defineEmits<{ recarregar: [] }>()
defineSlots<{ default?(): unknown }>()

const recarregar = useTemplateRef('recarregar')
defineExpose({ focar: () => recarregar.value?.$el.focus() })
</script>

<template>
  <div class="flex flex-wrap items-center gap-2 bg-cartao p-2">
    <Botao ref="recarregar" variante="fantasma" icone="lucide:rotate-cw" rotulo="Recarregar" @click="$emit('recarregar')" />
    <p class="flex h-9 min-w-0 basis-full items-center gap-2 rounded-medio bg-campo px-3 text-pequeno -order-1 @lg:flex-1 @lg:basis-0 @lg:order-none">
      <slot />
      <span class="so-leitores">Endereço:</span>
      <LinkExterno :endereco="endereco" tom="herdado" class="truncate" :title="endereco" />
    </p>
    <Botao :href="endereco" icone="lucide:external-link" class="flex-1 @lg:flex-none">Abrir em outra aba</Botao>
  </div>
</template>
