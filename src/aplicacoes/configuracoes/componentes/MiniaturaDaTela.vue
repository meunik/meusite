<script setup lang="ts">
import { computed } from 'vue'
import PapelDeParede from '@/componentes/sistema/PapelDeParede.vue'
import { materialDaJanela, materialGeral } from '@/sistema/fundos'
import { temas } from '@/sistema/temas'
import type { DefinicaoDePele, IdFundo, IdPapel, IdTema } from '@/tipos/sistema'
import CelularEmMiniatura from './CelularEmMiniatura.vue'
import JanelaEmMiniatura from './JanelaEmMiniatura.vue'

/** A área de trabalho em miniatura: papel, barras e duas janelas, com as cores do tema, os materiais do fundo e a forma da pele. */
const { tema, fundo, pele } = defineProps<{ tema: IdTema; fundo: IdFundo; papel: IdPapel; pele: DefinicaoDePele }>()

const aoLado = computed(() => pele.barra.lado === 'esquerda')
const formaDaBarra = computed(() => {
  if (aoLado.value) return 'w-4 flex-col'
  return pele.barra.formato === 'flutuante' ? 'mx-auto mb-1 h-4 rounded-medio px-2' : 'h-3.5'
})

/** As cores e o material de verdade do que a miniatura mostra. Tema e material andam juntos (ver `vestir`, no store). */
const cores = computed(() => ({ 'data-tema': tema, 'data-tema-tipo': temas.find((item) => item.id === tema)?.tipo }))
const vestirJanela = (emUso: boolean) => ({ ...cores.value, 'data-material': materialDaJanela(fundo, emUso) })
</script>

<template>
  <span class="absolute inset-0 flex flex-col" v-bind="cores" :data-material="materialGeral(fundo)" aria-hidden="true">
    <PapelDeParede :id="papel" miniatura />
    <CelularEmMiniatura v-if="pele.celular" :forma="pele.celular" :aplicativo="vestirJanela(true)" />
    <span v-if="pele.barraSuperior" class="relative h-2 bg-barra vidro-barra" />
    <span v-if="!pele.celular" class="relative flex min-h-0 flex-1" :class="aoLado ? 'flex-row' : 'flex-col-reverse'">
      <span class="flex items-center justify-center gap-1 bg-barra vidro-barra" :class="formaDaBarra">
        <span v-for="item in 4" :key="item" class="size-1.5 rounded-pilula" :class="item === 1 ? 'bg-destaque' : 'bg-icone-normal'" />
      </span>
      <span class="relative min-h-0 flex-1">
        <JanelaEmMiniatura :pele="pele" v-bind="vestirJanela(false)" class="absolute top-[8%] left-[10%] h-3/5 w-1/2" />
        <JanelaEmMiniatura :pele="pele" v-bind="vestirJanela(true)" class="absolute top-[26%] left-[34%] h-[66%] w-[56%]" />
      </span>
    </span>
  </span>
</template>
