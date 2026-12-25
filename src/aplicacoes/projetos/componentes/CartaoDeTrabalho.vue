<script setup lang="ts">
import Cartao from '@/componentes/base/Cartao.vue'
import Etiqueta from '@/componentes/base/Etiqueta.vue'
import Icone from '@/componentes/base/Icone.vue'
import ListaDeTecnologias from '@/componentes/perfil/ListaDeTecnologias.vue'
import type { Trabalho } from '@/tipos/dominio'

defineProps<{ trabalho: Trabalho }>()
</script>

<template>
  <Cartao marca="li">
    <div class="flex items-center gap-3">
      <span class="grid size-11 shrink-0 place-items-center rounded-medio bg-campo">
        <Icone :nome="trabalho.icone" :tamanho="24" class="text-icone-ativo" />
      </span>
      <div class="min-w-0 flex-1">
        <h4 class="text-corpo">{{ trabalho.nome }}</h4>
        <p class="text-pequeno">{{ trabalho.papel }}, {{ trabalho.periodo }}</p>
      </div>
    </div>
    <p v-if="trabalho.situacao" class="flex"><Etiqueta tom="aviso" icone="lucide:construction">{{ trabalho.situacao }}</Etiqueta></p>
    <p class="text-pequeno">{{ trabalho.descricao }}</p>
    <p class="text-pequeno"><strong class="font-semibold text-texto-titulo">Onde atuei:</strong> {{ trabalho.atuacao }}</p>
    <ListaDeTecnologias class="mt-auto" :icones="trabalho.tecnologias" />
  </Cartao>
</template>
