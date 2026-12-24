<script setup lang="ts">
import Icone from '@/componentes/base/Icone.vue'
import type { NoAlto } from '@/stores/janelas'

/** Os botões que o aplicativo põe ao lado do nome dele: só o ícone, com o nome para leitor de tela e para quem segura o dedo. */
defineProps<{ acoes: NonNullable<NoAlto['acoes']> }>()
</script>

<template>
  <div class="relative ml-auto flex shrink-0 items-center">
    <component
      :is="acao.endereco ? 'a' : 'button'"
      v-for="acao in acoes"
      :key="acao.rotulo"
      v-bind="acao.endereco ? { href: acao.endereco, target: '_blank', rel: 'noopener noreferrer' } : { type: 'button' }"
      :aria-label="acao.rotulo"
      :title="acao.rotulo"
      data-acao-no-alto
      class="grid size-11 place-items-center rounded-pilula text-inherit"
      @click="acao.aoTocar?.()"
    >
      <Icone :nome="acao.icone" :tamanho="21" />
    </component>
  </div>
</template>
