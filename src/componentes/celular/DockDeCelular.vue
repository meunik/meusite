<script setup lang="ts">
import ListaReordenavel from '@/componentes/gestos/ListaReordenavel.vue'
import { usePreferenciasStore } from '@/stores/preferencias'
import IconeNaTela from './IconeNaTela.vue'
import type { ItemDaTela } from './naTela'

/** Os fixos, sem nome embaixo: ficam no lugar enquanto as telas passam. */
defineProps<{ apps: ItemDaTela[]; comFundo: boolean }>()

const preferencias = usePreferenciasStore()
</script>

<template>
  <nav
    aria-label="Barra de aplicativos"
    class="mx-auto w-full max-w-110 shrink-0"
    :class="comFundo ? 'rounded-barra bg-(--fundo-barra) py-2 shadow-brilho' : 'px-1'"
  >
    <ListaReordenavel
      :itens="apps"
      :chave="(app) => app.id"
      :rotulo="(app) => app.titulo"
      nome="Aplicativos na barra"
      orientacao="horizontal"
      class="justify-around"
      @reordenar="preferencias.definirOrdemDaBarra"
    >
      <template #item="{ item }"><IconeNaTela :item="item" sem-nome :data-barra-app="item.id" /></template>
    </ListaReordenavel>
  </nav>
</template>
