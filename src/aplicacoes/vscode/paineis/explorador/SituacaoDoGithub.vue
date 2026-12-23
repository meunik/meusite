<script setup lang="ts">
import Botao from '@/componentes/base/Botao.vue'
import Icone from '@/componentes/base/Icone.vue'
import { DADOS } from '@/dados'
import { useGithubStore } from '@/stores/github'
import GuiasDeRecuo from './GuiasDeRecuo.vue'

/** O que a pasta GitHub mostra enquanto não tem repositórios. */
defineProps<{ nivel: number }>()

const github = useGithubStore()
</script>

<template>
  <div role="none" class="relative py-1 pr-2 text-texto-secundario" :style="{ paddingLeft: `${28 + nivel * 12}px` }">
    <GuiasDeRecuo :nivel="nivel" />
    <p v-if="github.estado === 'erro'" role="alert" class="flex items-start gap-1.5 text-texto-principal">
      <Icone nome="lucide:triangle-alert" :tamanho="14" class="mt-0.5 text-aviso" />
      Não foi possível carregar os repositórios
    </p>
    <p v-else role="status">{{ github.estado === 'ok' ? 'Nenhum repositório público' : 'Carregando repositórios…' }}</p>
    <div v-if="github.estado === 'erro'" class="mt-1.5 flex flex-wrap gap-1.5">
      <Botao tamanho="pequeno" icone="lucide:rotate-cw" @click="github.buscarRepositorios()">Tentar de novo</Botao>
      <Botao tamanho="pequeno" icone="lucide:external-link" :href="DADOS.github.perfil">Ver no GitHub</Botao>
    </div>
  </div>
</template>
