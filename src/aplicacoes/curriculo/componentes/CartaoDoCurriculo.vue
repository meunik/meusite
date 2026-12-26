<script setup lang="ts">
import Botao from '@/componentes/base/Botao.vue'
import Cartao from '@/componentes/base/Cartao.vue'
import LinkExterno from '@/componentes/base/LinkExterno.vue'
import TextoMarcado from '@/componentes/conteudo/TextoMarcado.vue'
import ListaDeTecnologias from '@/componentes/perfil/ListaDeTecnologias.vue'
import { useJanelasStore } from '@/stores/janelas'
import type { ItemDoCurriculo } from '../secoes'
import { emProjetos } from '../trabalhos'

/** Um emprego, um curso ou um projeto. Campo vazio não aparece. */
defineProps<{ item: ItemDoCurriculo }>()

const janelas = useJanelasStore()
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
    <div v-if="item.projetos" class="flex flex-wrap items-center gap-x-3 gap-y-1">
      <Botao tamanho="pequeno" icone="lucide:folder-code" class="max-md:min-h-11" @click="janelas.abrir('projetos', { empresa: item.projetos.empresa })">
        Ver {{ emProjetos(item.projetos.quantos) }}
      </Botao>
      <span v-if="item.projetos.somados.length" class="text-mini text-texto-secundario">{{ item.projetos.somados.join(' e ') }} somados</span>
    </div>
  </Cartao>
</template>
