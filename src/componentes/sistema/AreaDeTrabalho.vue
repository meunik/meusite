<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import CamadaDeJanelas from '@/componentes/janelas/CamadaDeJanelas.vue'
import BarraDeApps from './BarraDeApps.vue'
import BarraSuperior from './BarraSuperior.vue'
import IconesDaArea from './IconesDaArea.vue'
import MenuDeAplicativos from './MenuDeAplicativos.vue'
import PilhaDeAvisos from './PilhaDeAvisos.vue'
import { useAreaLivre } from './useAreaLivre'
import { useMoldura } from './useMoldura'

/**
 * As barras ocupam espaço na grade e as janelas só existem na célula do meio: maximizar nunca cobre barra.
 * Trocar a pele muda classes, nunca remonta nada. O papel de parede é da `App.vue`, por trás da área e do bloqueio.
 * `overflow-clip`, e não `hidden`: assim o foco num controle meio fora da tela não rola a área.
 */
const pele = useMoldura()
const livre = useTemplateRef<HTMLElement>('livre')
useAreaLivre(livre)

const lugarDaBarra = computed(() => (pele.value.barra.lado === 'esquerda' ? 'col-start-1 row-start-2' : 'col-span-2 col-start-1 row-start-3'))
</script>

<template>
  <div class="relative isolate grid size-full grid-cols-[auto_minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] overflow-clip">
    <BarraSuperior v-if="pele.barraSuperior" class="col-span-2 col-start-1 row-start-1" />
    <div ref="livre" class="relative col-start-2 row-start-2 min-w-0">
      <IconesDaArea />
      <CamadaDeJanelas />
      <MenuDeAplicativos />
      <PilhaDeAvisos />
    </div>
    <BarraDeApps :class="lugarDaBarra" />
  </div>
</template>
