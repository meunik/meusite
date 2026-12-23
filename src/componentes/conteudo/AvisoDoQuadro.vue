<script setup lang="ts">
import Botao from '@/componentes/base/Botao.vue'

/** Interno: cobre a página do `QuadroExterno` quando ela demora ou pode não ter carregado. */
defineProps<{ titulo: string; texto: string; nome: string; endereco: string; podeMostrar: boolean }>()
defineEmits<{ tentar: []; mostrar: [] }>()
defineSlots<{ default?(): unknown }>()
</script>

<template>
  <div class="rolagem flex bg-janela p-6">
    <div class="m-auto flex max-w-[460px] flex-col items-center gap-4 text-center">
      <div v-if="$slots.default" class="[zoom:3]"><slot /></div>
      <div role="status">
        <p class="text-grande font-semibold text-balance text-texto-titulo">{{ titulo }}</p>
        <p class="pt-2 text-texto-secundario">{{ texto }}</p>
      </div>
      <Botao variante="primario" icone="lucide:external-link" :href="endereco">Abrir {{ nome }} em outra aba</Botao>
      <div class="flex flex-wrap justify-center gap-2">
        <Botao variante="fantasma" @click="$emit('tentar')">Tentar de novo</Botao>
        <Botao v-if="podeMostrar" variante="fantasma" @click="$emit('mostrar')">Mostrar a página</Botao>
      </div>
    </div>
  </div>
</template>
