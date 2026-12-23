<script setup lang="ts">
import { onMounted } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import { useAmbiente } from '@/composables/useAmbiente'
import { marcarPronto } from '@/sistema/diagnostico'
import { temas } from '@/sistema/temas'
import { usePreferenciasStore } from '@/stores/preferencias'
import { alvo, parametrosDaVitrine } from './parametros'
import VitrineDeAcoes from './VitrineDeAcoes.vue'
import VitrineDeAplicacao from './VitrineDeAplicacao.vue'
import VitrineDeCartoes from './VitrineDeCartoes.vue'
import VitrineDeListas from './VitrineDeListas.vue'
import VitrineDePerfil from './VitrineDePerfil.vue'
import VitrineDeSinais from './VitrineDeSinais.vue'

/** Só em desenvolvimento: `?vitrine=1` mostra a base; `?vitrine=<app>` abre uma aplicação sozinha. */
useAmbiente()
const preferencias = usePreferenciasStore()
preferencias.iniciar(parametrosDaVitrine)
onMounted(marcarPronto)
</script>

<template>
  <VitrineDeAplicacao v-if="alvo !== '1'" :id="alvo" />
  <main v-else class="rolagem h-full bg-principal p-4">
    <header class="mb-4 flex flex-wrap items-center gap-2">
      <h1 class="flex-1 text-grande">Vitrine</h1>
      <Botao
        v-for="tema in temas"
        :key="tema.id"
        tamanho="pequeno"
        :ativo="preferencias.tema === tema.id"
        @click="preferencias.definirTema(tema.id)"
      >
        {{ tema.nome }}
      </Botao>
    </header>
    <div class="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-3">
      <VitrineDeAcoes />
      <VitrineDeListas />
      <VitrineDeCartoes />
      <VitrineDeSinais />
      <VitrineDePerfil />
    </div>
  </main>
</template>
