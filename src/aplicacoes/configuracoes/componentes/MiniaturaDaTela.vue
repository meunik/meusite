<script setup lang="ts">
import { computed } from 'vue'
import PapelDeParede from '@/componentes/sistema/PapelDeParede.vue'
import { temas } from '@/sistema/temas'
import type { DefinicaoDePele, IdFundo, IdPapel, IdTema } from '@/tipos/sistema'

/** A área de trabalho em miniatura: papel, barras e uma janela, com as cores do tema, o material do fundo e a forma da pele. */
const { tema, pele } = defineProps<{ tema: IdTema; fundo: IdFundo; papel: IdPapel; pele: DefinicaoDePele }>()

const CORES = { fechar: 'bg-controle-fechar', minimizar: 'bg-controle-minimizar', maximizar: 'bg-controle-maximizar' }

const tipo = computed(() => temas.find((item) => item.id === tema)?.tipo)
const aoLado = computed(() => pele.barra.lado === 'esquerda')
const formaDaBarra = computed(() => {
  if (aoLado.value) return 'w-4 flex-col'
  return pele.barra.formato === 'flutuante' ? 'mx-auto mb-1 h-4 rounded-medio px-2' : 'h-3.5'
})
const formatoDoControle = computed(() => (pele.janela.formato === 'retangular' ? 'h-0.5 w-1.5' : 'size-1.5 rounded-pilula'))
const cantos = computed(() => (pele.janela.formato === 'retangular' ? 'rounded-pequeno' : 'rounded-medio'))
</script>

<template>
  <!-- `data-tema` e `data-fundo` aqui dentro: a miniatura usa as cores e o material de verdade do que ela mostra. -->
  <span class="absolute inset-0 flex flex-col" :data-tema="tema" :data-tema-tipo="tipo" :data-fundo="fundo" aria-hidden="true">
    <PapelDeParede :id="papel" miniatura />
    <span v-if="pele.barraSuperior" class="relative h-2 bg-barra vidro-barra" />
    <span class="relative flex min-h-0 flex-1" :class="aoLado ? 'flex-row' : 'flex-col-reverse'">
      <span class="flex items-center justify-center gap-1 bg-barra vidro-barra" :class="formaDaBarra">
        <span v-for="item in 4" :key="item" class="size-1.5 rounded-pilula" :class="item === 1 ? 'bg-destaque' : 'bg-icone-normal'" />
      </span>
      <span class="grid min-h-0 flex-1 place-items-center">
        <span class="flex h-4/5 w-3/5 flex-col gap-1 overflow-hidden bg-janela vidro shadow-leve" :class="cantos">
          <span
            class="flex h-3 shrink-0 items-center gap-1 bg-janela-barra px-1.5"
            :class="{ 'justify-end': pele.janela.ladoDosControles === 'direita' }"
          >
            <span
              v-for="controle in pele.janela.ordem"
              :key="controle"
              :class="[formatoDoControle, pele.janela.formato === 'circulo-colorido' ? CORES[controle] : 'bg-icone-normal']"
            />
          </span>
          <span class="mx-2 h-1 w-1/3 rounded-pilula bg-destaque" />
          <span class="mx-2 h-1 w-2/3 rounded-pilula bg-texto-secundario" />
          <span class="mx-2 h-1 w-1/2 rounded-pilula bg-texto-secundario" />
        </span>
      </span>
    </span>
  </span>
</template>
