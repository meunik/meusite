<script setup lang="ts">
import Icone from '@/componentes/base/Icone.vue'
import { useMenu } from '@/componentes/sistema/useMenu'
import type { DefinicaoDeCelular } from '@/tipos/sistema'

/** As bolinhas das telas. No formato `busca`, elas só aparecem enquanto a tela anda; parada, é o botão de procurar. */
const { forma } = defineProps<{ total: number; atual: number; rolando: boolean; forma: DefinicaoDeCelular['indicador'] }>()
defineEmits<{ ir: [indice: number] }>()

const { aberto, alternarMenu } = useMenu()
</script>

<template>
  <div class="grid h-11 shrink-0 place-items-center *:[grid-area:1/1]">
    <button
      type="button"
      data-abre-menu
      aria-haspopup="dialog"
      :aria-expanded="aberto"
      :class="forma === 'bolinhas'
        ? 'so-leitores'
        : ['relative flex h-8 items-center gap-1.5 rounded-pilula bg-(--fundo-widget) px-3.5 text-pequeno text-texto-titulo shadow-leve transition-opacity duration-(--duracao-media) after:absolute after:-inset-2', { 'opacity-0': rolando }]"
      @click="alternarMenu"
    >
      <Icone nome="lucide:search" :tamanho="13" /> {{ forma === 'bolinhas' ? 'Todos os aplicativos' : 'Buscar' }}
    </button>
    <nav
      aria-label="Telas"
      class="flex transition-opacity duration-(--duracao-media)"
      :class="{ 'pointer-events-none opacity-0': forma === 'busca' && !rolando }"
    >
      <button
        v-for="indice in total"
        :key="indice"
        type="button"
        class="grid size-6 place-items-center"
        :aria-label="`Tela ${indice} de ${total}`"
        :aria-current="indice - 1 === atual || undefined"
        :tabindex="forma === 'busca' ? -1 : undefined"
        @click="$emit('ir', indice - 1)"
      >
        <span
          class="block size-1.75 rounded-pilula bg-texto-sobre-papel transition-opacity duration-(--duracao-media)"
          :class="{ 'opacity-40': indice - 1 !== atual }"
        />
      </button>
    </nav>
  </div>
</template>
