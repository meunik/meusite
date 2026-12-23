<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import EstadoVazio from '@/componentes/base/EstadoVazio.vue'
import { acharApp, aplicacoes } from '@/sistema/registro'
import { argsDe } from './parametros'

/** Uma aplicação em tela cheia, sem o sistema de janelas. */
const { id } = defineProps<{ id: string }>()

const app = acharApp(id)
const Conteudo = app && defineAsyncComponent(app.componente)
const args = argsDe(app?.id ?? id)
const existentes = aplicacoes.map((item) => item.id).join(', ') || 'nenhuma ainda'
</script>

<template>
  <div class="@container relative flex h-full flex-col overflow-hidden bg-janela">
    <component :is="Conteudo" v-if="Conteudo" :args="args" />
    <EstadoVazio
      v-else
      icone="app:aplicacao"
      titulo="Aplicação não registrada"
      :texto="`Não há registro para “${id}”. Registradas: ${existentes}.`"
    />
  </div>
</template>
