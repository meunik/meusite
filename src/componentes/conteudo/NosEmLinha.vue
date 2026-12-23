<script setup lang="ts">
import LinkExterno from '@/componentes/base/LinkExterno.vue'
import type { NoEmLinha } from '@/utilitarios/markdown/tipos'

/** Interno: desenha a árvore em linha para `TextoMarcado` e `Markdown`. Todo texto é escapado pelo Vue. */
defineProps<{ nos: NoEmLinha[] }>()

const MARCAS = { forte: 'strong', enfase: 'em', riscado: 's' }
</script>

<template>
  <template v-for="(no, indice) in nos" :key="indice">
    <template v-if="no.tipo === 'texto'">{{ no.texto }}</template>
    <br v-else-if="no.tipo === 'quebra'">
    <code v-else-if="no.tipo === 'codigo'" class="rounded-pequeno bg-terciario box-decoration-clone px-1.5 py-px text-[.88em] wrap-anywhere">{{ no.texto }}</code>
    <LinkExterno v-else-if="no.tipo === 'link'" :endereco="no.endereco"><NosEmLinha :nos="no.filhos" /></LinkExterno>
    <component :is="MARCAS[no.tipo]" v-else :class="{ 'font-semibold': no.tipo === 'forte' }"><NosEmLinha :nos="no.filhos" /></component>
  </template>
</template>
