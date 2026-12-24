<script setup lang="ts">
import ListaReordenavel from '@/componentes/gestos/ListaReordenavel.vue'
import AtalhoDeAplicativo from '@/componentes/sistema/AtalhoDeAplicativo.vue'
import { useJanelasStore } from '@/stores/janelas'
import { usePreferenciasStore } from '@/stores/preferencias'
import type { DefinicaoApp } from '@/tipos/aplicacoes'

/** Os fixos, sem nome embaixo. */
defineProps<{ apps: DefinicaoApp[]; comFundo: boolean }>()

const janelas = useJanelasStore()
const preferencias = usePreferenciasStore()
</script>

<template>
  <nav
    aria-label="Barra de aplicativos"
    class="mx-auto w-full max-w-110 shrink-0"
    :class="{ 'rounded-barra bg-(--fundo-barra) px-2 py-2.5 shadow-brilho vidro-barra': comFundo }"
  >
    <ListaReordenavel
      :itens="apps"
      :chave="(app) => app.id"
      :rotulo="(app) => app.titulo"
      nome="Aplicativos na barra"
      orientacao="horizontal"
      class="justify-around max-[22rem]:-mx-1.5"
      @reordenar="preferencias.definirOrdemDaBarra"
    >
      <template #item="{ item }">
        <AtalhoDeAplicativo :app="item" lugar="celular" sem-nome :title="item.titulo" :data-barra-app="item.id" @click="janelas.abrir(item.id)" />
      </template>
    </ListaReordenavel>
  </nav>
</template>
