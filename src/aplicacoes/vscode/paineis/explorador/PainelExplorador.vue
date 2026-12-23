<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import { useArquivosStore } from '../../stores/arquivos'
import SecaoDoPainel from '../comum/SecaoDoPainel.vue'
import ArvoreDeArquivos from './ArvoreDeArquivos.vue'
import EditoresAbertos from './EditoresAbertos.vue'
import type { TipoDeItem } from './linhas'

const arquivos = useArquivosStore()
const criando = ref<TipoDeItem | null>(null)
const painel = useTemplateRef<HTMLElement>('painel')
const altura = ref(0)

function comecarACriar(tipo: TipoDeItem) {
  if (arquivos.destino) arquivos.abrirPasta(arquivos.destino)
  criando.value = tipo
}

const observador = new ResizeObserver(([medida]) => { altura.value = medida?.contentRect.height ?? 0 })
onMounted(() => painel.value && observador.observe(painel.value))
onBeforeUnmount(() => observador.disconnect())
</script>

<template>
  <div ref="painel" class="flex h-full min-h-0 flex-col text-pequeno">
    <EditoresAbertos :disponivel="altura" />
    <SecaoDoPainel titulo="Diretório" preenche class="flex-1">
      <template #acoes>
        <Botao variante="fantasma" tamanho="pequeno" icone="lucide:file-plus" rotulo="Novo arquivo" @click="comecarACriar('arquivo')" />
        <Botao variante="fantasma" tamanho="pequeno" icone="lucide:folder-plus" rotulo="Nova pasta" @click="comecarACriar('pasta')" />
        <Botao variante="fantasma" tamanho="pequeno" icone="lucide:copy-minus" rotulo="Recolher pastas" @click="arquivos.recolherTodas()" />
      </template>
      <ArvoreDeArquivos v-model:criando="criando" />
    </SecaoDoPainel>
  </div>
</template>
