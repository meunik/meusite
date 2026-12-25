<script setup lang="ts">
import { computed, useId } from 'vue'
import Icone from './Icone.vue'

const { nivel = 2, tamanho, variante = 'normal' } = defineProps<{
  titulo: string
  icone?: string
  /** Quantos itens a seção tem, ao lado do título: continua à vista quando o título é cortado. */
  quantidade?: number
  nivel?: 2 | 3
  /** Tamanho do título; sem isto, vem do nível. */
  tamanho?: 'mini' | 'corpo' | 'medio' | 'grande'
  /** `painel`: título miúdo em maiúsculas, colado no conteúdo (painéis laterais). */
  variante?: 'normal' | 'painel'
  /** O título vira botão que mostra e esconde o conteúdo. */
  recolhivel?: boolean
  /** O conteúdo rola dentro da altura que sobrar. */
  preenche?: boolean
  id?: string
}>()
defineSlots<{ default?(): unknown; acoes?(): unknown }>()
const aberta = defineModel<boolean>('aberta', { default: true })

const TAMANHOS = { mini: 'text-mini', corpo: 'text-corpo', medio: 'text-medio', grande: 'text-grande' }
const VARIANTES = {
  normal: { secao: 'gap-2', cabecalho: '', titulo: '', botao: '' },
  painel: { secao: 'gap-0', cabecalho: 'min-h-8 px-1', titulo: 'tracking-wider uppercase', botao: 'min-h-6 uppercase' }
}

const idDoConteudo = useId()
const estilo = computed(() => VARIANTES[variante])
const tamanhoDoTitulo = computed(() => {
  const padrao = variante === 'painel' ? 'mini' : nivel === 2 ? 'medio' : 'corpo'
  return TAMANHOS[tamanho ?? padrao]
})
</script>

<template>
  <section :id="id" class="flex flex-col" :class="[estilo.secao, preenche && 'min-h-0']" :aria-label="titulo">
    <header class="flex shrink-0 items-center gap-2" :class="estilo.cabecalho">
      <component :is="`h${nivel}`" class="min-w-0 flex-1" :class="[tamanhoDoTitulo, estilo.titulo]">
        <button
          v-if="recolhivel"
          type="button"
          class="flex w-full items-center gap-1 rounded-pequeno text-left hover:bg-hover"
          :class="estilo.botao"
          :aria-expanded="aberta"
          :aria-controls="idDoConteudo"
          @click="aberta = !aberta"
        >
          <Icone
            nome="lucide:chevron-right"
            class="transition-transform duration-(--duracao-rapida)"
            :class="{ 'rotate-90': aberta }"
          />
          <span class="truncate">{{ titulo }}</span>
          <span v-if="quantidade !== undefined" class="shrink-0 font-normal text-texto-secundario">({{ quantidade }})</span>
        </button>
        <span v-else class="flex items-center gap-2">
          <Icone v-if="icone" :nome="icone" :tamanho="18" class="text-icone-ativo" />
          <span class="truncate">{{ titulo }}</span>
          <span v-if="quantidade !== undefined" class="shrink-0 font-normal text-texto-secundario">({{ quantidade }})</span>
        </span>
      </component>
      <slot name="acoes" />
    </header>
    <div v-show="aberta" :id="idDoConteudo" :class="{ 'rolagem min-h-0 flex-1': preenche }">
      <slot />
    </div>
  </section>
</template>
