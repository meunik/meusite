<script setup lang="ts">
import { DADOS } from '@/dados'

const { nome, sobreNome, cargo } = DADOS.curriculo.informacoesPessoais
</script>

<template>
  <div>
    <h1 class="fi-nome">{{ nome }} {{ sobreNome }}</h1>
    <p class="fi-sub">{{ cargo }}</p>
  </div>
</template>
