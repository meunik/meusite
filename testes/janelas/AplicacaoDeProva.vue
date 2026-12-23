<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { useJanelaAtual } from '@/composables/useJanelaAtual'
import type { ArgsApp } from '@/tipos/sistema'
import { contagem } from './contagem'

/** Faz as vezes de uma aplicação: campo inicial, rolagem, iframe (Fotos) e erro (Quebrada). */
const { args } = defineProps<{ args: ArgsApp }>()
const janela = useJanelaAtual()
const app = document.querySelector<HTMLElement>(`[data-janela="${janela.id}"]`)?.dataset.app ?? ''
if (app === 'quebrada' && !contagem.consertada) throw new Error('erro de propósito')

onMounted(() => { contagem.montagens += 1 })
onUnmounted(() => { contagem.desmontagens += 1 })
</script>

<template>
  <iframe v-if="app === 'fotos'" title="Quadro" src="/testes/janelas/quadro.html" style="flex: 1" @load="contagem.cargas += 1" />
  <div v-else class="rolagem flex min-h-0 flex-1 flex-col gap-3 p-4">
    <input data-foco-inicial :aria-label="`Campo de ${app}`" class="bg-campo rounded-medio p-2">
    <button type="button" @click="janela.definirTitulo('Outro título')">Trocar título</button>
    <p>{{ app }} {{ JSON.stringify(args) }} ativa: {{ janela.ativa }}</p>
    <p v-for="n in 40" :key="n" class="text-texto-secundario">Linha {{ n }} para haver o que rolar.</p>
  </div>
</template>
