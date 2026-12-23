<script setup lang="ts">
import { useAbas } from '@/composables/useAbas'
import { useRedimensionar } from '@/composables/useRedimensionar'
import { computed, ref, onMounted, onUnmounted } from 'vue'

import AbaExploradorConteudo from '@/components/abas/AbaExploradorConteudo.vue'
import AbaPesquisaConteudo from '@/components/abas/AbaPesquisaConteudo.vue'
import AbaGitConteudo from '@/components/abas/AbaGitConteudo.vue'
import AbaExtensoesConteudo from '@/components/abas/AbaExtensoesConteudo.vue'
import AbaCameraConteudo from '@/components/abas/AbaCameraConteudo.vue'
import AbaUsuarioConteudo from '@/components/abas/AbaUsuarioConteudo.vue'

const { abaAtiva } = useAbas()
const { largura, iniciarRedimensionamento } = useRedimensionar(250, 180, 600)

const larguraTela = ref(window.innerWidth)
const telaPequena = computed(() => larguraTela.value < 640)

const atualizarLargura = () => larguraTela.value = window.innerWidth

onMounted(() => window.addEventListener('resize', atualizarLargura))
onUnmounted(() => window.removeEventListener('resize', atualizarLargura))

const componenteAtual = computed(() => {
  const mapa = {
    explorador: AbaExploradorConteudo,
    pesquisa: AbaPesquisaConteudo,
    git: AbaGitConteudo,
    extensoes: AbaExtensoesConteudo,
    usuario: AbaUsuarioConteudo,
    camera: AbaCameraConteudo
  }
  return abaAtiva.value ? mapa[abaAtiva.value] : null
})

const tituloAba = computed(() => {
  const titulos = {
    explorador: 'EXPLORADOR',
    pesquisa: 'PESQUISA',
    git: 'CONTROLE DE CÓDIGO-FONTE',
    extensoes: 'EXTENSÕES',
    usuario: 'USUÁRIO',
    camera: 'CÂMERA'
  }
  return abaAtiva.value ? titulos[abaAtiva.value] : ''
})
</script>

<template>
  <div v-if="abaAtiva" class="relative h-full bg-secundario border-r border-borda-principal flex flex-col" :style="telaPequena ? { width: '100%' } : { width: largura + 'px' }">
    <div class="px-5 h-8.75 py-2 bg-secundario border-b border-borda-principal text-texto-principal text-[11px] font-semibold tracking-wider flex items-center">
      <h3 class="m-0 text-[11px] uppercase">{{ tituloAba }}</h3>
    </div>
    <div class="flex-1 overflow-hidden">
      <component :is="componenteAtual" />
    </div>
    <div v-if="!telaPequena" class="absolute top-0 right-0 w-1 h-full cursor-ew-resize z-10 hover:bg-borda-destaque" @mousedown="iniciarRedimensionamento"></div>
  </div>
</template>
