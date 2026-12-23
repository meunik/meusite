<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from 'vue'
import CamadaDeJanelas from '@/componentes/janelas/CamadaDeJanelas.vue'
import Icone from '@/componentes/base/Icone.vue'
import { useJanelasStore } from '@/stores/janelas'
import { usePreferenciasStore } from '@/stores/preferencias'
import { usePele } from '@/composables/usePele'
import { aplicacoes } from './registroDeProva'

/** Uma área e uma barra mínimas, para exercitar as janelas sem depender das barras de verdade. */
const store = useJanelasStore()
const preferencias = usePreferenciasStore()
const pele = usePele()
const celula = useTemplateRef<HTMLElement>('celula')
const ordem = ref(aplicacoes.slice(0, 8))

onMounted(() => {
  const alvo = celula.value
  if (!alvo) return
  const medir = () => store.definirArea({ largura: alvo.clientWidth, altura: alvo.clientHeight })
  medir()
  new ResizeObserver(medir).observe(alvo)
})
</script>

<template>
  <div
    style="position: relative; display: grid; height: 100%; overflow: clip"
    :style="pele.barra.lado === 'esquerda' ? 'grid-template: 1fr / 64px 1fr' : 'grid-template: 1fr 48px / 1fr'"
  >
    <div class="papel" :data-papel="preferencias.papel" />
    <div ref="celula" style="min-width: 0; min-height: 0; order: 1"><CamadaDeJanelas /></div>
    <nav
      class="bg-barra"
      style="z-index: var(--z-barra); display: flex; gap: 8px; align-items: center; justify-content: center"
      :style="pele.barra.lado === 'esquerda' ? 'order: 0; flex-direction: column' : 'order: 2'"
    >
      <button v-for="app in ordem" :key="app.id" type="button" :aria-label="app.titulo" :data-barra-app="app.id" @click="store.acionarNaBarra(app.id)">
        <Icone :nome="app.icone" :tamanho="26" />
      </button>
      <button type="button" data-inverter @click="ordem = [...ordem].reverse()">inverter</button>
    </nav>
  </div>
</template>
