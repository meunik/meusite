<script setup lang="ts">
import Pares from '@/componentes/base/Pares.vue'
import CodigoColorido from '@/componentes/conteudo/CodigoColorido.vue'
import TextoMarcado from '@/componentes/conteudo/TextoMarcado.vue'
import type { Bloco } from '@/tipos/cerebro'

/** Um bloco da resposta: título, texto, lista, pares de rótulo e valor ou o texto de um arquivo. */
defineProps<{ bloco: Bloco }>()

const ITEM = 'relative pl-[2ch] before:absolute before:left-0 before:text-texto-destaque before:content-["-"] not-first:mt-1'
</script>

<template>
  <TextoMarcado v-if="bloco.tipo === 'titulo'" marca="h3" class="font-bold leading-[1.6] not-first:mt-2" :texto="bloco.texto" />
  <ul v-else-if="bloco.tipo === 'lista'">
    <TextoMarcado v-for="(item, indice) in bloco.itens" :key="indice" marca="li" :class="ITEM" :texto="item" />
  </ul>
  <Pares v-else-if="bloco.tipo === 'pares'" :itens="bloco.itens" empilhavel>
    <template #rotulo="{ rotulo }"><TextoMarcado class="text-terminal-suave" :texto="rotulo" /></template>
    <template #valor="{ valor }"><TextoMarcado class="text-texto-titulo @min-[520px]:text-terminal-texto" :texto="valor" /></template>
  </Pares>
  <CodigoColorido v-else-if="bloco.tipo === 'codigo'" :codigo="bloco.texto" :linguagem="bloco.linguagem" :numeros="false" class="max-h-80" />
  <TextoMarcado v-else marca="p" :texto="bloco.texto" />
</template>
