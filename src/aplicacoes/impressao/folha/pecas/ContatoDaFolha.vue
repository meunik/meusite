<script setup lang="ts">
import LinkExterno from '@/componentes/base/LinkExterno.vue'
import { DADOS } from '@/dados'
import { contatosDe } from '../contatos'

/** Uma linha só, com separador, ou um contato por linha. */
defineProps<{ emColuna?: boolean }>()

const contatos = contatosDe(DADOS.curriculo)
</script>

<template>
  <div v-if="emColuna" class="fi-contato">
    <p v-for="contato in contatos" :key="contato.rotulo" class="fi-p">
      <LinkExterno :endereco="contato.endereco" :rotulo="contato.rotulo" />
    </p>
  </div>
  <p v-else class="fi-contato">
    <template v-for="(contato, indice) in contatos" :key="contato.rotulo">
      <template v-if="indice">{{ '  ·  ' }}</template>
      <LinkExterno :endereco="contato.endereco" :rotulo="contato.rotulo" />
    </template>
  </p>
</template>
