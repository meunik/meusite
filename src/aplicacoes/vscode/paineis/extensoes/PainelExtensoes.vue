<script setup lang="ts">
import { computed, ref } from 'vue'
import Campo from '@/componentes/base/Campo.vue'
import { EXTENSOES } from '../../arquivos/extensoes'
import { pesquisarExtensoes } from '../../arquivos/pesquisar'
import ItemDeExtensao from '../comum/ItemDeExtensao.vue'
import SecaoDoPainel from '../comum/SecaoDoPainel.vue'

const filtro = ref('')
const visiveis = computed(() => pesquisarExtensoes(filtro.value, EXTENSOES))
</script>

<template>
  <div class="flex h-full min-h-0 flex-col text-pequeno">
    <Campo v-model="filtro" tipo="search" rotulo="Filtrar extensões" dica="Filtrar extensões" icone="lucide:search" class="shrink-0 p-2" />
    <SecaoDoPainel titulo="Instaladas" :contagem="visiveis.length" preenche class="flex-1">
      <div class="flex flex-col gap-1 px-1 pb-6">
        <ItemDeExtensao v-for="extensao in visiveis" :key="extensao.id" :extensao="extensao" />
        <p v-if="!visiveis.length" role="status" class="px-3 py-3 text-center wrap-anywhere text-texto-secundario">
          Nenhuma extensão com “{{ filtro.trim() }}”.
        </p>
      </div>
    </SecaoDoPainel>
  </div>
</template>
