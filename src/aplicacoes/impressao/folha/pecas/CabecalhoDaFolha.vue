<script setup lang="ts">
import ContatoDaFolha from './ContatoDaFolha.vue'
import NomeDaFolha from './NomeDaFolha.vue'

/** Nome, cargo e contato: entram sempre, em todo modelo. */
defineProps<{ contatoEmColuna?: boolean }>()
</script>

<template>
  <header class="fi-cabecalho">
    <NomeDaFolha />
    <ContatoDaFolha :em-coluna="contatoEmColuna" />
  </header>
</template>
