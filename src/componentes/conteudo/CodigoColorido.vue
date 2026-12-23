<script setup lang="ts">
import { computed } from 'vue'
import { realcar } from './realce'

/** Com números é o arquivo aberto no editor (fundo do editor, sem cantos); sem números, um trecho num cartão. */
const { codigo, linguagem, numeros = true } = defineProps<{
  codigo: string
  /** Nome ou extensão: 'typescript', 'ts', 'vue', 'json'... Desconhecida aparece sem cor. */
  linguagem: string
  numeros?: boolean
}>()

const colorido = computed(() => realcar(codigo, linguagem))
const contagem = computed(() => Array.from(codigo.split('\n'), (_, indice) => indice + 1).join('\n'))
</script>

<template>
  <div
    class="rolagem max-w-full font-codigo text-pequeno text-cod-pontuacao"
    :class="numeros ? 'bg-principal' : 'rounded-medio bg-cartao'"
    role="region"
    aria-label="Código"
    tabindex="0"
  >
    <div class="flex w-max min-w-full bg-inherit wrap-normal">
      <pre v-if="numeros" aria-hidden="true" class="sticky left-0 bg-inherit vidro py-3 pr-4 pl-3 text-right text-cod-comentario select-none">{{ contagem }}</pre>
      <pre class="flex-1 py-3 pr-4" :class="{ 'pl-4': !numeros }"><code v-if="colorido !== null" v-html="colorido" /><code v-else>{{ codigo }}</code></pre>
    </div>
  </div>
</template>

<style scoped>
/* O tema do realce: as classes do highlight.js apontam para os tokens de código. */
code :deep(:is(.hljs-keyword, .hljs-tag, .hljs-name, .hljs-attr, .hljs-selector-tag, .hljs-selector-class, .hljs-selector-id, .hljs-section, .hljs-type)) { color: var(--cod-chave); }
code :deep(:is(.hljs-string, .hljs-regexp, .hljs-link, .hljs-code, .hljs-addition)) { color: var(--cod-texto); }
code :deep(:is(.hljs-number, .hljs-literal, .hljs-title, .hljs-built_in, .hljs-symbol, .hljs-bullet, .hljs-attribute, .hljs-variable, .hljs-selector-attr, .hljs-selector-pseudo)) { color: var(--cod-numero); }
code :deep(:is(.hljs-comment, .hljs-quote, .hljs-meta, .hljs-deletion)) { color: var(--cod-comentario); }
code :deep(:is(.hljs-punctuation, .hljs-operator, .hljs-subst, .hljs-params, .hljs-property)) { color: var(--cod-pontuacao); }
code :deep(:is(.hljs-comment, .hljs-emphasis)) { font-style: italic; }
code :deep(:is(.hljs-section, .hljs-strong)) { font-weight: 600; }
</style>
