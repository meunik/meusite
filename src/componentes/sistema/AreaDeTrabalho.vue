<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import AplicativosAbertos from '@/componentes/celular/AplicativosAbertos.vue'
import BarraDeGestos from '@/componentes/celular/BarraDeGestos.vue'
import TelaInicial from '@/componentes/celular/TelaInicial.vue'
import TodosOsAplicativos from '@/componentes/celular/TodosOsAplicativos.vue'
import { useVoltarDoAparelho } from '@/componentes/celular/useVoltarDoAparelho'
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
 * No celular não há barras: tela inicial por baixo, um aplicativo por vez e a barrinha de gestos.
 * Trocar a pele nunca remonta as janelas. O papel de parede é da `App.vue`, por trás da área e do bloqueio.
 * `overflow-clip`, e não `hidden`: assim o foco num controle meio fora da tela não rola a área.
 */
const pele = useMoldura()
const livre = useTemplateRef<HTMLElement>('livre')
useAreaLivre(livre)
useVoltarDoAparelho()

const lugarDaBarra = computed(() => (pele.value.barra.lado === 'esquerda' ? 'col-start-1 row-start-2' : 'col-span-2 col-start-1 row-start-3'))
</script>

<template>
  <div class="relative isolate grid size-full grid-cols-[auto_minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] overflow-clip">
    <BarraSuperior v-if="pele.barraSuperior" class="col-span-2 col-start-1 row-start-1" />
    <div ref="livre" class="relative col-start-2 row-start-2 min-w-0">
      <TelaInicial v-if="pele.celular" :forma="pele.celular" />
      <IconesDaArea v-else />
      <CamadaDeJanelas />
      <template v-if="pele.celular">
        <AplicativosAbertos :forma="pele.celular.abertos" />
        <BarraDeGestos />
        <TodosOsAplicativos :forma="pele.celular.lista" />
      </template>
      <MenuDeAplicativos v-else />
      <PilhaDeAvisos />
    </div>
    <BarraDeApps v-if="!pele.celular" :class="lugarDaBarra" />
  </div>
</template>
