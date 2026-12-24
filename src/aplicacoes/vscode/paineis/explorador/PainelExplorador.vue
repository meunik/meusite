<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import { useArquivosStore } from '../../stores/arquivos'
import { useSalvamentoStore } from '../../stores/salvamento'
import SecaoDoPainel from '../comum/SecaoDoPainel.vue'
import ArvoreDeArquivos from './ArvoreDeArquivos.vue'
import EditoresAbertos from './EditoresAbertos.vue'

const arquivos = useArquivosStore()
const salvamento = useSalvamentoStore()
const criando = ref(false)
const painel = useTemplateRef<HTMLElement>('painel')
const altura = ref(0)

function comecarACriar() {
  if (arquivos.destino) arquivos.abrirPasta(arquivos.destino)
  criando.value = true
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
        <Botao variante="fantasma" tamanho="pequeno" icone="lucide:file-plus" rotulo="Novo arquivo" @click="salvamento.criarRascunho()" />
        <Botao variante="fantasma" tamanho="pequeno" icone="lucide:folder-plus" rotulo="Nova pasta" @click="comecarACriar" />
        <Botao variante="fantasma" tamanho="pequeno" icone="lucide:copy-minus" rotulo="Recolher pastas" @click="arquivos.recolherTodas()" />
      </template>
      <ArvoreDeArquivos v-model:criando="criando" />
    </SecaoDoPainel>
  </div>
</template>
