<script setup lang="ts">
import FotoDoMarcos from '@/componentes/perfil/FotoDoMarcos.vue'
import { DADOS } from '@/dados'

/** Pé do painel: de quem é a sessão. */
const { nome, cargo } = DADOS.curriculo.informacoesPessoais
</script>

<template>
  <div class="mt-4 flex items-center gap-3 rounded-medio bg-cartao px-3 py-2">
    <FotoDoMarcos :tamanho="32" />
    <p class="min-w-0 truncate text-pequeno text-texto-titulo">
      {{ nome }}<span class="block truncate text-mini text-texto-secundario">{{ cargo }}</span>
    </p>
  </div>
</template>
