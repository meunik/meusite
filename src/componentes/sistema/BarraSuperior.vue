<script setup lang="ts">
import { computed } from 'vue'
import Icone from '@/componentes/base/Icone.vue'
import { usePele } from '@/composables/usePele'
import { acharApp } from '@/sistema/registro'
import { useJanelasStore } from '@/stores/janelas'
import Bandeja from './Bandeja.vue'
import Relogio from './Relogio.vue'
import { useMenu } from './useMenu'

const pele = usePele()
const janelas = useJanelasStore()
const { aberto, alternarMenu } = useMenu()

const nomeDaAtiva = computed(() => {
  const { ativa } = janelas
  return ativa ? acharApp(ativa.app)?.titulo ?? ativa.titulo : 'Área de trabalho'
})
</script>

<template>
  <header
    class="relative z-(--z-barra) grid h-(--altura-barra-superior) grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center bg-(--fundo-barra) px-2 text-pequeno text-texto-principal backdrop-blur-xl select-none"
    aria-label="Barra do sistema"
  >
    <button
      v-if="pele.superior.inicio === 'atividades'"
      type="button"
      data-abre-menu
      aria-haspopup="menu"
      :aria-expanded="aberto"
      class="h-6 justify-self-start rounded-pilula px-3 font-semibold text-texto-titulo transition-colors duration-(--duracao-rapida) hover:bg-hover"
      :class="{ 'bg-ativo': aberto }"
      @click="alternarMenu"
    >
      Atividades
    </button>
    <div v-else class="flex min-w-0 items-center gap-3 px-2 text-texto-titulo">
      <Icone nome="app:marca" :tamanho="20" />
      <strong class="truncate font-semibold">{{ nomeDaAtiva }}</strong>
    </div>
    <Relogio v-if="pele.superior.relogio === 'centro'" compacto="linha" class="font-semibold text-texto-titulo" />
    <Bandeja class="col-start-3 justify-self-end" :relogio="pele.superior.relogio === 'direita' ? 'linha' : undefined" />
  </header>
</template>
