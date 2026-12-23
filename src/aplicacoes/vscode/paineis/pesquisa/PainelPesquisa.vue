<script setup lang="ts">
import { nextTick, useTemplateRef, watch } from 'vue'
import Campo from '@/componentes/base/Campo.vue'
import { useEditorStore } from '../../stores/editor'
import ItemDeExtensao from '../comum/ItemDeExtensao.vue'
import SecaoDoPainel from '../comum/SecaoDoPainel.vue'
import ArquivoEncontrado from './ArquivoEncontrado.vue'
import { usePesquisa } from './usePesquisa'

const { termo, achados, extensoes, vazio, nada, resumo } = usePesquisa()
const editor = useEditorStore()
const campo = useTemplateRef('campo')
// O painel continua montado depois de fechado: quem diz que ele voltou é a store.
watch(() => editor.painel, async (painel) => {
  await nextTick()
  if (painel === 'pesquisa') campo.value?.focar()
}, { immediate: true, flush: 'post' })
</script>

<template>
  <div class="flex h-full min-h-0 flex-col text-pequeno">
    <Campo ref="campo" v-model="termo" tipo="search" rotulo="Pesquisar" dica="Pesquisar" icone="lucide:search" class="shrink-0 p-2" />
    <p role="status" class="so-leitores">{{ resumo }}</p>
    <p v-if="vazio" class="px-4 py-3 text-center text-texto-secundario">Digite para pesquisar nos arquivos e nas aplicações.</p>
    <p v-else-if="nada" class="px-4 py-3 text-center wrap-anywhere text-texto-secundario">Nenhum resultado para “{{ termo.trim() }}”.</p>
    <div v-else class="rolagem min-h-0 flex-1 px-1 pb-6">
      <SecaoDoPainel v-if="achados.length" titulo="Arquivos" :contagem="achados.length">
        <ArquivoEncontrado v-for="achado in achados" :key="achado.item.caminho" :achado="achado" />
      </SecaoDoPainel>
      <SecaoDoPainel v-if="extensoes.length" titulo="Aplicações" :contagem="extensoes.length">
        <ItemDeExtensao v-for="extensao in extensoes" :key="extensao.id" :extensao="extensao" />
      </SecaoDoPainel>
    </div>
  </div>
</template>
