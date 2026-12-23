<script setup lang="ts">
import Icone from '@/componentes/base/Icone.vue'
import { acharApp } from '@/sistema/registro'
import { useJanelasStore } from '@/stores/janelas'
import Relogio from './Relogio.vue'

/** Canto das barras: Configurações e, conforme a pele, o relógio. */
defineProps<{ relogio?: 'linha' | 'pilha' }>()

const janelas = useJanelasStore()
const configuracoes = acharApp('configuracoes')
</script>

<template>
  <div class="flex h-full shrink-0 items-center gap-1 px-1 text-texto-principal">
    <button
      v-if="configuracoes"
      type="button"
      :aria-label="configuracoes.titulo"
      :title="configuracoes.titulo"
      class="grid h-full max-h-10 w-9 place-items-center rounded-medio transition-colors duration-(--duracao-rapida) hover:bg-hover hover:text-texto-titulo max-md:w-11"
      @click="janelas.abrir(configuracoes.id)"
    >
      <Icone nome="lucide:sliders-horizontal" />
    </button>
    <Relogio v-if="relogio" :compacto="relogio" class="px-2" />
  </div>
</template>
