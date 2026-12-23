<script setup lang="ts">
import { DADOS } from '@/dados'
import SecaoDaFolha from './SecaoDaFolha.vue'

/** "Frontend: Vue.js, ..." numa linha ou, com `emBloco`, a categoria em cima e os nomes embaixo. */
const { separador = ', ' } = defineProps<{ titulo: string; emBloco?: boolean; separador?: string }>()

const categorias = DADOS.curriculo.habilidades
const nomes = (itens: { nome: string }[]) => itens.map((item) => item.nome).join(separador)
</script>

<template>
  <SecaoDaFolha id="habilidades" :titulo="titulo">
    <div class="fi-habilidades">
      <template v-for="{ categoria, itens } in categorias" :key="categoria">
        <div v-if="emBloco" class="fi-item">
          <p class="fi-forte">{{ categoria }}</p>
          <p class="fi-p">{{ nomes(itens) }}</p>
        </div>
        <p v-else class="fi-p"><strong>{{ categoria }}:</strong> {{ nomes(itens) }}</p>
      </template>
    </div>
  </SecaoDaFolha>
</template>
