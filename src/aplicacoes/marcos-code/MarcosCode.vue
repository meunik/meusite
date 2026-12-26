<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import { useAmbiente } from '@/composables/useAmbiente'
import { useConversaStore } from '@/stores/conversa'
import { useGithubStore } from '@/stores/github'
import type { ArgsApp } from '@/tipos/sistema'
import CampoDeMensagem from './componentes/CampoDeMensagem.vue'
import ListaDeMensagens from './componentes/ListaDeMensagens.vue'
import { useConversa } from './composables/useConversa'
import { useTela } from './composables/useTela'

const { args } = defineProps<{ args: ArgsApp }>()

const conversa = useConversaStore()
const { ehCelular } = useAmbiente()
const lista = useTemplateRef('lista')
const campo = useTemplateRef('campo')
const areaDaConversa = computed(() => lista.value?.elemento ?? null)

const tela = useTela(areaDaConversa)
const { enviar, receber, receberAnexos, encerrar } = useConversa(tela)

/** No celular o foco no campo abriria o teclado por cima da resposta. */
function devolverFoco() {
  if (ehCelular.value) areaDaConversa.value?.focus({ preventScroll: true })
  else campo.value?.focar()
}

function sugerir(frase: string) {
  devolverFoco()
  enviar(frase)
}

onMounted(() => {
  // Em segundo plano, para a lista já estar pronta quando perguntarem. Nunca rejeita.
  void useGithubStore().buscarRepositorios()
  receber(args.comandos)
  receberAnexos(args.anexos)
})
/** `args` é outro objeto a cada vez que alguém abre a janela de novo. */
watch(() => args, ({ comandos, anexos }) => {
  receber(comandos)
  receberAnexos(anexos)
}, { flush: 'post' })
onBeforeUnmount(encerrar)
</script>

<template>
  <div class="relative flex min-h-0 flex-1 flex-col bg-terminal font-codigo text-corpo/[1.6] text-terminal-texto [container-type:size]">
    <ListaDeMensagens
      ref="lista"
      :turnos="conversa.turnos"
      @scroll.passive="tela.aoRolar"
      @sugerir="sugerir"
      @clicar-no-fundo="ehCelular || campo?.focar()"
    />
    <CampoDeMensagem ref="campo" :enviadas="conversa.enviadas" @enviar="enviar" @clicar-em-enviar="devolverFoco" />
    <!-- A resposta inteira, lida uma vez; o texto que aparece aos poucos fica fora daqui. -->
    <div class="so-leitores" aria-live="polite"><p v-if="conversa.anuncio.texto" :key="conversa.anuncio.vez">{{ conversa.anuncio.texto }}</p></div>
  </div>
</template>
