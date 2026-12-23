<script setup lang="ts">
import ItemDeLista from '@/componentes/base/ItemDeLista.vue'
import { iconeDoArquivo } from '@/icones/arquivos'
import { useArquivosStore } from '../stores/arquivos'
import type { ItemDaArvore } from '../tipos'

/** Atalhos para arquivos, nas boas-vindas. */
defineProps<{ titulo: string; itens: ItemDaArvore[]; vazio?: string }>()
const arquivos = useArquivosStore()
</script>

<template>
  <section>
    <h4 class="mb-2 text-grande text-texto-secundario">{{ titulo }}</h4>
    <ul v-if="itens.length" class="-ml-2">
      <li v-for="{ caminho, nome } in itens" :key="caminho">
        <ItemDeLista
          :titulo="nome"
          :icone="iconeDoArquivo(nome)"
          :title="caminho"
          densidade="compacta"
          @click="arquivos.abrirArquivo(caminho)"
        />
      </li>
    </ul>
    <p v-else class="text-pequeno text-texto-secundario">{{ vazio }}</p>
  </section>
</template>
