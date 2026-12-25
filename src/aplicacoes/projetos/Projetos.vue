<script setup lang="ts">
import EstadoVazio from '@/componentes/base/EstadoVazio.vue'
import Secao from '@/componentes/base/Secao.vue'
import CartaoDeAplicacao from './componentes/CartaoDeAplicacao.vue'
import CartaoDeProjeto from './componentes/CartaoDeProjeto.vue'
import ProjetosDeTrabalho from './componentes/ProjetosDeTrabalho.vue'
import { projetos, semProjeto } from './lista'

/** O que o Marcos fez: os projetos dele, as aplicações que estão no ar e os sistemas em que atuou no trabalho. */
</script>

<template>
  <EstadoVazio v-if="!projetos.length && !semProjeto.length" icone="app:projetos" titulo="Nenhum projeto nos dados." />
  <div
    v-else
    role="region"
    aria-label="Projetos e aplicações"
    tabindex="0"
    data-foco-inicial
    class="rolagem min-h-0 flex-1 p-4 focus-visible:-outline-offset-2 @xl:p-6"
  >
    <div class="mx-auto flex max-w-270 flex-col gap-6">
      <!-- Sem título: a página já se chama Projetos. -->
      <ul v-if="projetos.length" class="flex flex-col gap-3">
        <CartaoDeProjeto v-for="projeto in projetos" :key="projeto.nome" :projeto="projeto" />
      </ul>
      <Secao v-if="semProjeto.length" titulo="Aplicações no ar">
        <ul class="grid grid-cols-1 gap-3 @xl:grid-cols-2">
          <CartaoDeAplicacao v-for="publicada in semProjeto" :key="publicada.app.id" v-bind="publicada" />
        </ul>
      </Secao>
      <ProjetosDeTrabalho />
    </div>
  </div>
</template>
