<script setup lang="ts">
import { computed } from 'vue'
import BlocosDeMarkdown from './BlocosDeMarkdown.vue'
import CodigoColorido from './CodigoColorido.vue'
import { analisarMarkdown, LIMITE_DO_MARKDOWN } from '@/utilitarios/markdown/analisar'

/** Documento em markdown, inclusive de terceiros. Não tem rolagem nem margem de página: isso é de quem usa. */
const { texto, limite = LIMITE_DO_MARKDOWN, base } = defineProps<{
  texto: string
  limite?: number
  /** Pasta dos links relativos (`https://github.com/meunik/x/blob/HEAD`). Sem ela, eles viram só texto. */
  base?: string
}>()
defineSlots<{ codigo?(props: { codigo: string; linguagem: string }): unknown }>()

const blocos = computed(() => analisarMarkdown(texto, { limite, base }))
</script>

<template>
  <div class="flex flex-col gap-3 leading-relaxed wrap-anywhere text-texto-principal [&_strong]:text-texto-titulo">
    <BlocosDeMarkdown :blocos="blocos">
      <template #codigo="bloco">
        <slot name="codigo" v-bind="bloco">
          <CodigoColorido v-bind="bloco" :numeros="false" />
        </slot>
      </template>
    </BlocosDeMarkdown>
    <p v-if="texto.length > limite" class="text-pequeno text-texto-secundario">
      Texto cortado: aqui aparecem só os primeiros {{ limite.toLocaleString('pt-BR') }} caracteres.
    </p>
  </div>
</template>
