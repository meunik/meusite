<script setup lang="ts">
import { computed } from 'vue'
import IconeDoAplicativo from '@/componentes/sistema/IconeDoAplicativo.vue'
import { useAmbiente } from '@/composables/useAmbiente'
import { usePele } from '@/composables/usePele'
import { acharApp } from '@/sistema/registro'
import ControlesDeJanela from './ControlesDeJanela.vue'
import type { Janela } from '@/tipos/sistema'

/** Barra de título das três peles. Os gestos são de `Janela.vue`: os ouvintes caem no `<header>`. */
const { janela, ativa } = defineProps<{ janela: Janela; ativa: boolean }>()

const pele = usePele()
const { ehCelular } = useAmbiente()

const app = computed(() => acharApp(janela.app))
const centralizado = computed(() => pele.value.janela.titulo === 'centro')
const controlesAEsquerda = computed(() => pele.value.janela.ladoDosControles === 'esquerda')
const rotulo = computed(() => ehCelular.value
  ? `Janela ${janela.titulo}`
  : `Mover janela ${janela.titulo} (setas movem, Shift+setas redimensionam, Enter maximiza)`)
</script>

<template>
  <header
    data-cabecalho
    role="group"
    tabindex="0"
    :aria-label="rotulo"
    class="flex h-(--altura-titulo) shrink-0 touch-none items-center overflow-hidden rounded-t-[inherit] transition-colors duration-(--duracao-media) select-none focus-visible:-outline-offset-2 max-md:h-11 max-md:touch-auto"
    :class="ativa ? 'bg-janela-barra text-texto-titulo' : 'bg-janela-barra-inativa text-texto-secundario'"
  >
    <!-- Com o título ao centro, os dois lados têm o mesmo peso: ele fica no meio da janela, não do espaço que sobra. -->
    <div v-if="centralizado || controlesAEsquerda" class="flex h-full items-center" :class="{ 'flex-1': centralizado }">
      <ControlesDeJanela v-if="controlesAEsquerda" :janela="janela" />
    </div>
    <div class="flex min-w-0 items-center gap-2 px-3" :class="{ 'flex-1': !centralizado }">
      <IconeDoAplicativo v-if="pele.janela.comIcone && app" :app="app" :tamanho="16" />
      <h2
        :id="`titulo-${janela.id}`"
        class="truncate text-pequeno text-inherit"
        :class="centralizado ? 'font-semibold' : 'font-medium'"
      >
        {{ janela.titulo }}
      </h2>
    </div>
    <div v-if="centralizado || !controlesAEsquerda" class="flex h-full items-center justify-end" :class="{ 'flex-1': centralizado }">
      <ControlesDeJanela v-if="!controlesAEsquerda" :janela="janela" />
    </div>
  </header>
</template>
