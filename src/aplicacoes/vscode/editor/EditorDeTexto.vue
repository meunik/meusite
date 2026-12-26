<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import CodigoColorido from '@/componentes/conteudo/CodigoColorido.vue'
import type { Aba } from '../tipos'
import { extensaoDe } from './linguagens'
import { useCampoVivo } from './useCampoVivo'

/**
 * Texto editável com cor e números. O campo é transparente e fica exatamente por cima do código colorido:
 * é o código que dá o tamanho aos dois, e quem rola é o contêiner.
 */
defineProps<{ aba: Aba }>()
const texto = defineModel<string>('texto', { required: true })

const { aoEscrever, aoCompor, aoTerminar } = useCampoVivo(useTemplateRef('campo'), texto)
const numeros = computed(() => texto.value.split('\n').map((_, indice) => indice + 1).join('\n'))
</script>

<template>
  <div class="rolagem min-h-0 flex-1 bg-principal font-codigo text-pequeno">
    <div class="flex min-h-full w-max min-w-full bg-inherit">
      <pre aria-hidden="true" class="sticky left-0 z-1 bg-inherit vidro py-3 pl-3 text-right text-cod-comentario select-none">{{ numeros }}</pre>
      <div class="relative flex-1">
        <!-- A quebra a mais: o <pre> ignora a última, e o campo não. -->
        <CodigoColorido
          :codigo="`${texto}\n`"
          :linguagem="extensaoDe(aba.titulo)"
          :numeros="false"
          aria-hidden="true"
          tabindex="-1"
          class="overflow-visible! rounded-none! bg-transparent!"
        />
        <textarea
          ref="campo"
          :aria-label="`Conteúdo de ${aba.titulo}`"
          spellcheck="false"
          autocapitalize="off"
          autocomplete="off"
          wrap="off"
          @input="aoEscrever"
          @compositionstart="aoCompor"
          @compositionend="aoTerminar"
          class="absolute inset-0 size-full resize-none overflow-hidden bg-transparent py-3 pr-4 pl-4 whitespace-pre text-transparent caret-texto-titulo -outline-offset-2"
        />
      </div>
    </div>
  </div>
</template>
