<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import { useEscalaDaFolha } from '../composables/useEscalaDaFolha'
import { descrever, type Escolha } from '../escolha'
import Folha from '../folha/Folha.vue'

/** A folha A4 reduzida para caber na janela, igual à que vai para o papel. */
const { escolha } = defineProps<{ escolha: Escolha; zoom: number }>()

const palco = useTemplateRef<HTMLElement>('palco')
const ampliada = ref(false)
const { escala, tamanho } = useEscalaDaFolha(palco, ampliada)
const descricao = computed(() => descrever(escolha))
</script>

<template>
  <section aria-label="Pré-visualização" class="flex min-h-0 min-w-0 flex-col bg-secundario">
    <header class="flex items-center justify-between gap-3 px-4 py-2">
      <p role="status" class="min-w-0 text-pequeno">{{ descricao }}</p>
      <span class="hidden @min-[720px]:block">
        <Botao tamanho="pequeno" icone="lucide:zoom-in" :ativo="ampliada" @click="ampliada = !ampliada">Ampliar</Botao>
      </span>
    </header>
    <div ref="palco" class="min-h-0 flex-1 px-4 pt-1 pb-4 @min-[720px]:rolagem">
      <div role="img" :aria-label="`Folha A4 no modelo ${descricao}`" class="mx-auto overflow-hidden rounded-pequeno shadow-flutuante" :style="tamanho">
        <!-- inert: é uma prévia, os links da folha não entram na ordem do Tab. -->
        <Folha v-bind="escolha" :zoom="zoom" inert class="origin-top-left" :style="{ transform: `scale(${escala})` }" />
      </div>
    </div>
  </section>
</template>
