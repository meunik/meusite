<script setup lang="ts">
import Icone from '@/componentes/base/Icone.vue'
import type { Aba } from '../tipos'
import { dicaDaAba, idDaAba, idDoDocumento } from './abas'
import IconeDaAba from './IconeDaAba.vue'

/** Uma aba da faixa. O botão do meio fecha; `pendente` troca o X por uma bolinha até o mouse chegar perto; arrastar é da lista em volta. */
defineProps<{ aba: Aba; ativa: boolean; arrastando: boolean; pendente?: boolean }>()
const emit = defineEmits<{ ativar: []; fechar: [] }>()

const aoSoltarOutroBotao = ({ button }: MouseEvent) => { if (button === 1) emit('fechar') }
</script>

<template>
  <!-- O mousedown do botão do meio ligaria a rolagem automática do navegador. -->
  <div
    class="group flex h-9 max-w-52 items-center border-t-2 border-r border-r-borda-secundaria transition-colors duration-(--duracao-rapida)"
    :class="[
      ativa ? 'border-t-aba-borda-ativa bg-principal text-aba-texto-ativo' : 'border-t-transparent bg-secundario text-aba-texto hover:text-aba-texto-ativo',
      arrastando && 'shadow-flutuante'
    ]"
    @mousedown.middle.prevent
    @auxclick="aoSoltarOutroBotao"
  >
    <button
      :id="idDaAba(aba.caminho)"
      type="button"
      role="tab"
      :aria-selected="ativa"
      :aria-controls="ativa ? idDoDocumento(aba.caminho) : undefined"
      :tabindex="ativa ? 0 : -1"
      :data-foco-inicial="ativa || undefined"
      :title="dicaDaAba(aba)"
      class="flex h-full min-w-0 items-center gap-2 pr-1 pl-3 -outline-offset-2"
      @click="emit('ativar')"
    >
      <IconeDaAba :aba="aba" />
      <span class="truncate">{{ aba.titulo }}</span>
    </button>
    <button
      type="button"
      data-sem-arraste
      tabindex="-1"
      :aria-label="`Fechar ${aba.titulo}`"
      title="Fechar (Delete)"
      class="mx-1 flex size-6 shrink-0 items-center justify-center rounded-pequeno hover:bg-hover hover:text-texto-titulo"
      @click="emit('fechar')"
    >
      <span v-if="pendente" class="size-2.5 rounded-full bg-current group-hover:hidden" aria-label="Não salvo" />
      <!-- A classe fica fora do ícone, que tem o próprio `display`. -->
      <span :class="{ 'hidden group-hover:block': pendente }"><Icone nome="lucide:x" :tamanho="14" /></span>
    </button>
  </div>
</template>
