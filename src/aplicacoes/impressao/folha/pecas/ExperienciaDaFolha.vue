<script setup lang="ts">
import TextoMarcado from '@/componentes/conteudo/TextoMarcado.vue'
import { DADOS } from '@/dados'
import type { EstiloDeStack } from '../secoes'
import SecaoDaFolha from './SecaoDaFolha.vue'
import StackDaFolha from './StackDaFolha.vue'
import TopoDaExperiencia, { type Arranjo } from './TopoDaExperiencia.vue'

defineProps<{ titulo: string; arranjo: Arranjo; stack?: EstiloDeStack }>()

const experiencias = DADOS.curriculo.experiencia
</script>

<template>
  <SecaoDaFolha id="experiencia" :titulo="titulo">
    <div class="fi-experiencias">
      <div v-for="experiencia in experiencias" :key="experiencia.empresa + experiencia.periodo" class="fi-exp">
        <TopoDaExperiencia :experiencia="experiencia" :arranjo="arranjo" />
        <TextoMarcado v-if="experiencia.descricao" marca="p" class="fi-p" :texto="experiencia.descricao" />
        <ul v-if="experiencia.realizacoes.length" class="fi-lista">
          <TextoMarcado
            v-for="realizacao in experiencia.realizacoes"
            :key="realizacao"
            marca="li"
            class="fi-lista__item"
            :texto="realizacao"
          />
        </ul>
        <StackDaFolha :icones="experiencia.stacks" :estilo="stack" />
      </div>
    </div>
  </SecaoDaFolha>
</template>
