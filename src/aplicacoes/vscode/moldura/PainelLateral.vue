<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import Divisor from '@/componentes/gestos/Divisor.vue'
import { gravar } from '@/utilitarios/armazenar'
import { paineis } from '../paineis'
import { useEditorStore } from '../stores/editor'
import { ATIVIDADES, ID_DO_PAINEL } from './atividades'
import { CHAVE_DA_LARGURA, LARGURA_MINIMA, LARGURA_PADRAO } from './usePainel'

/** O painel da atividade escolhida: ao lado do editor, com divisa, ou por cima dele, como gaveta. */
defineProps<{ gaveta: boolean; maximo: number }>()
const emit = defineEmits<{ recolher: [] }>()
const largura = defineModel<number>('largura', { required: true })

const editor = useEditorStore()
/** Recolhido, continua montado com o último painel: a pesquisa digitada não se perde. */
const ultimo = shallowRef(editor.painel ?? 'explorador')
watch(() => editor.painel, (id) => { if (id) ultimo.value = id })
const titulo = computed(() => ATIVIDADES.find(({ id }) => id === ultimo.value)?.nome)
</script>

<template>
  <Transition enter-from-class="opacity-0" leave-to-class="opacity-0">
    <div
      v-if="gaveta && editor.painel"
      class="absolute inset-y-0 right-0 left-12 z-2 bg-veu transition-opacity duration-(--duracao-media)"
      @click="emit('recolher')"
    />
  </Transition>
  <aside
    v-show="editor.painel"
    :id="ID_DO_PAINEL"
    :aria-label="titulo"
    class="flex min-h-0 flex-col border-r border-borda-secundaria bg-secundario"
    :class="gaveta ? 'absolute inset-y-0 left-12 z-3 w-[min(300px,calc(100%-88px))] shadow-flutuante vidro' : 'shrink-0'"
    :style="gaveta ? undefined : { width: `${largura}px` }"
  >
    <h3 class="flex h-9 shrink-0 items-center px-4 text-mini tracking-wider text-texto-principal uppercase">{{ titulo }}</h3>
    <KeepAlive><component :is="paineis[ultimo]" /></KeepAlive>
  </aside>
  <!-- A divisa fica por cima da linha, sem ocupar lugar. -->
  <Divisor
    v-if="editor.painel && !gaveta"
    v-model="largura"
    :minimo="LARGURA_MINIMA"
    :maximo="maximo"
    :padrao="LARGURA_PADRAO"
    eixo="horizontal"
    rotulo="Largura do painel lateral"
    class="-mx-[3px]"
    @terminar="(valor) => gravar(CHAVE_DA_LARGURA, valor)"
  />
</template>
