<script setup lang="ts" generic="T extends { id: string }">
// Aqui any, #ff189a, border-b, outline-none e rgb(0 0 0) são só comentário.
/* nada de @ts-ignore nem de duration-300 */
import { computed } from 'vue'

const props = defineProps<{ itens: T[]; ativo: boolean }>()
const frase = 'Sem border nem ring: qualquer any no texto é só texto'
const chamado = 'Corrige o chamado #123 e o #456'
const titulo = "A borda do border collie, em tom red"
const icone = 'lucide:ring'
const outro = 'mdi:border-all'
const separador = /["'`]#fff|border-b/g
const primeiro = Promise.any([Promise.resolve(1)])
const metade = props.itens.length / 2 / 1
const classes = computed(() => ['rounded-medio bg-cartao', props.ativo && 'bg-ativo text-texto-titulo'])
</script>

<template>
  <!-- <hr> <p class="border bg-white" v-html="x"> em comentário não conta -->
  <section :class="classes" class="duration-(--duracao-rapida) shadow-flutuante focus-visible:outline-2">
    <h2 id="border-x">Como usar border-b, any, v-html e #ff189a</h2>
    <a href="#cafe" class="text-texto-destaque">Texto com rgb(0 0 0) e a &lt; b, a > b</a>
    <input class="outline-none focus-visible:bg-ativo" placeholder="Ex.: border-b ou #fff" aria-label="Cor #fff, sem borda">
    <Icone :nome="ativo ? 'lucide:divide' : icone" rotulo="duration: 300" />
    <p>{{ frase }} {{ chamado }} {{ titulo }} {{ outro }} {{ separador }} {{ primeiro }} {{ metade }} {{ 'any' }}</p>
    <svg fill="none" stroke="currentColor"><path d="M0 0h1" /></svg>
  </section>
</template>

<style scoped>
/* border: 1px solid #fff; duração 300ms */
section {
  border-radius: var(--radius-medio);
  color: color-mix(in srgb, var(--foco) 40%, transparent);
  box-shadow: 0 4px 12px var(--veu);
  transition: opacity var(--duracao-rapida) var(--ease-suave);
  animation-delay: 0ms;
  border: 0;
}
.traco { width: 1px; clip-path: inset(50%); }
section:focus-visible { outline: 2px solid var(--foco); }
</style>
