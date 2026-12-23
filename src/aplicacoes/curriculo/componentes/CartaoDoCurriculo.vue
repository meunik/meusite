<script setup lang="ts">
import Cartao from '@/componentes/base/Cartao.vue'
import LinkExterno from '@/componentes/base/LinkExterno.vue'
import TextoMarcado from '@/componentes/conteudo/TextoMarcado.vue'
import ListaDeTecnologias from '@/componentes/perfil/ListaDeTecnologias.vue'
import type { ItemDoCurriculo } from '../secoes'

/** Um emprego, um curso ou um projeto. Campo vazio não aparece. */
defineProps<{ item: ItemDoCurriculo }>()
</script>

<template>
  <Cartao marca="li" class="[&_strong]:text-texto-titulo">
    <div class="flex flex-col gap-0.5">
      <p v-if="item.periodo" class="text-mini font-semibold text-texto-secundario tabular-nums">{{ item.periodo }}</p>
      <h3 class="text-medio text-balance">
        <LinkExterno v-if="item.endereco" :endereco="item.endereco" tom="cartao">{{ item.titulo }}</LinkExterno>
        <template v-else>{{ item.titulo }}</template>
      </h3>
      <p v-if="item.local" class="text-pequeno">{{ item.local }}</p>
    </div>
    <TextoMarcado v-if="item.descricao" :texto="item.descricao" marca="p" class="max-w-[72ch]" />
    <ul v-if="item.realizacoes?.length" class="flex max-w-[72ch] list-disc flex-col gap-1.5 pl-5 marker:text-destaque">
      <TextoMarcado v-for="(realizacao, indice) in item.realizacoes" :key="indice" :texto="realizacao" marca="li" />
    </ul>
    <ListaDeTecnologias v-if="item.tecnologias?.length" :icones="item.tecnologias" aria-label="Tecnologias" />
  </Cartao>
</template>
