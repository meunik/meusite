<script setup lang="ts">
import AtalhoDeAplicativo from '@/componentes/sistema/AtalhoDeAplicativo.vue'
import { useJanelasStore } from '@/stores/janelas'
import type { ItemDaTela } from './naTela'

/** Um ícone do celular, com o nome embaixo ou só ele (`semNome`): abre a aplicação ou, se for site, outra aba. */
defineProps<{ item: ItemDaTela; semNome?: boolean }>()

const janelas = useJanelasStore()
</script>

<template>
  <AtalhoDeAplicativo
    :app="item"
    lugar="celular"
    :sem-nome="semNome"
    :title="semNome ? item.titulo : undefined"
    :endereco="item.endereco"
    @click="item.endereco || janelas.abrir(item.id)"
  >
    <slot>{{ item.titulo }}</slot>
  </AtalhoDeAplicativo>
</template>
