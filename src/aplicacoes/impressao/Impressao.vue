<script setup lang="ts">
import { useTemplateRef, watch } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import type { ArgsApp } from '@/tipos/sistema'
import OpcoesDaFolha from './componentes/OpcoesDaFolha.vue'
import PreviaDaFolha from './componentes/PreviaDaFolha.vue'
import { useAjusteDeFolha } from './composables/useAjusteDeFolha'
import { useEscolhaDaFolha } from './composables/useEscolhaDaFolha'
import Folha from './folha/Folha.vue'

const { args } = defineProps<{ args: ArgsApp }>()

const { escolha, alternarSecao } = useEscolhaDaFolha(() => args)
const papel = useTemplateRef<InstanceType<typeof Folha>>('papel')
const zoom = useAjusteDeFolha(papel, () => [escolha.layout, escolha.ocultar])

// Pedir de novo o mesmo modelo não muda a escolha, mas o cartão pode ter saído da vista.
const opcoes = useTemplateRef<InstanceType<typeof OpcoesDaFolha>>('opcoes')
watch(() => args, () => opcoes.value?.mostrarEscolhido(), { flush: 'post' })

const imprimir = () => window.print()
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <!-- Janela larga: opções e prévia lado a lado, cada uma com a sua rolagem. Estreita: uma embaixo da outra. -->
    <div data-estreita class="rolagem min-h-0 flex-1 @min-[720px]:grid @min-[720px]:grid-cols-[376px_minmax(0,1fr)] @min-[720px]:grid-rows-[minmax(0,1fr)] @min-[720px]:overflow-hidden">
      <OpcoesDaFolha ref="opcoes" :escolha="escolha" @modelo="escolha.layout = $event" @secao="alternarSecao" />
      <PreviaDaFolha :escolha="escolha" :zoom="zoom" />
    </div>

    <footer class="flex items-center justify-end gap-4 bg-cartao px-4 py-2.5">
      <p class="text-mini text-texto-secundario">Para guardar o arquivo, escolha "Salvar como PDF" na caixa de impressão.</p>
      <Botao variante="primario" icone="lucide:printer" @click="imprimir">Imprimir</Botao>
    </footer>

    <!-- A folha do papel, irmã de #app. É nela que se mede o zoom; folha.css a esconde na tela e só ela sai na impressão. -->
    <Teleport to="body">
      <div id="impressao"><Folha ref="papel" v-bind="escolha" :zoom="zoom" /></div>
    </Teleport>
  </div>
</template>
