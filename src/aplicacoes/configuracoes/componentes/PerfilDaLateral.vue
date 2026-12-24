<script setup lang="ts">
import FotoDoMarcos from '@/componentes/perfil/FotoDoMarcos.vue'
import { DADOS } from '@/dados'

const { nome, cargo } = DADOS.curriculo.informacoesPessoais
</script>

<template>
  <div class="flex items-center gap-3 px-1 py-2">
    <FotoDoMarcos :tamanho="48" />
    <p class="min-w-0 truncate font-semibold text-texto-titulo">
      {{ nome }}<span class="block truncate text-mini font-normal text-texto-secundario">{{ cargo }}</span>
    </p>
  </div>
</template>
