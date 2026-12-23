<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue'
import AvisoDoQuadro from './AvisoDoQuadro.vue'
import BarraDoQuadro from './BarraDoQuadro.vue'
import Carregando from '@/componentes/base/Carregando.vue'
import EstadoVazio from '@/componentes/base/EstadoVazio.vue'
import LinkExterno from '@/componentes/base/LinkExterno.vue'
import { avisoDoQuadro, useQuadro } from './useQuadro'

/** Um site dentro da janela. Só `https:`; demora e dúvida viram aviso, com a saída para outra aba sempre à vista. */
const { titulo, endereco } = defineProps<{ titulo: string; endereco: string }>()
defineSlots<{
  /** Imagem do site, de até 24 px: aparece assim ao lado do endereço e três vezes maior no aviso. */
  imagem?(): unknown
}>()

const { estado, tentativa, carregar, aoCarregar, mostrar } = useQuadro(() => endereco)
const aviso = computed(() => avisoDoQuadro(estado.value, titulo))

const barra = useTemplateRef('barra')
const cobertura = useTemplateRef('cobertura')
// O aviso vai sumir com o foco do teclado dentro dele: o foco passa para "Recarregar". Roda antes de o DOM mudar.
watch(aviso, (novo) => {
  if (!novo && cobertura.value?.$el.contains(document.activeElement)) barra.value?.focar()
})
</script>

<template>
  <EstadoVazio
    v-if="estado === 'invalido'"
    icone="lucide:globe-lock"
    :titulo="`O endereço de ${titulo} não pode ser aberto dentro desta janela.`"
  >
    <LinkExterno :endereco="endereco" />
  </EstadoVazio>
  <div v-else class="@container flex min-h-0 min-w-0 flex-1 flex-col">
    <BarraDoQuadro ref="barra" :endereco="endereco" @recarregar="carregar"><slot name="imagem" /></BarraDoQuadro>
    <div class="relative min-h-0 flex-1">
      <iframe
        :key="tentativa"
        :title="titulo"
        :src="endereco"
        referrerpolicy="no-referrer"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads allow-modals"
        class="block size-full"
        :class="{ invisible: aviso }"
        @load="aoCarregar"
      />
      <Carregando v-if="estado === 'carregando'" :texto="`Carregando ${titulo}…`" class="absolute inset-0 bg-janela" />
      <AvisoDoQuadro
        v-if="aviso"
        ref="cobertura"
        v-bind="aviso"
        :nome="titulo"
        :endereco="endereco"
        :pode-mostrar="estado === 'duvida'"
        class="absolute inset-0"
        @tentar="carregar"
        @mostrar="mostrar"
      >
        <slot name="imagem" />
      </AvisoDoQuadro>
    </div>
    <p v-if="estado === 'carregada'" class="bg-cartao px-3 py-1.5 text-mini text-texto-secundario">
      Se a página não aparecer aqui, o site pode estar fora do ar ou não permitir ser aberto dentro desta janela. Nesse caso, abra em outra aba.
    </p>
  </div>
</template>
