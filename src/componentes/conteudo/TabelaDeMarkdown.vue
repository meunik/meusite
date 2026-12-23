<script setup lang="ts">
import NosEmLinha from './NosEmLinha.vue'
import type { Tabela } from '@/utilitarios/markdown/tipos'

/** Interno: tabela que rola na horizontal quando não cabe. Linhas alternadas no lugar de bordas. */
defineProps<{ tabela: Tabela }>()

const ALINHAMENTOS = { esquerda: 'text-left', centro: 'text-center', direita: 'text-right' }
</script>

<template>
  <div class="rolagem max-w-full self-start rounded-medio bg-cartao" role="region" aria-label="Tabela" tabindex="0">
    <table class="text-pequeno wrap-normal">
      <thead class="bg-campo text-texto-titulo">
        <tr>
          <th v-for="(celula, coluna) in tabela.cabecalho" :key="coluna" scope="col" class="px-3 py-2 font-semibold" :class="ALINHAMENTOS[tabela.alinhamentos[coluna]]">
            <NosEmLinha :nos="celula" />
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(linha, indice) in tabela.linhas" :key="indice" class="even:bg-campo">
          <td v-for="(celula, coluna) in linha" :key="coluna" class="px-3 py-2 align-top" :class="ALINHAMENTOS[tabela.alinhamentos[coluna]]">
            <NosEmLinha :nos="celula" />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
