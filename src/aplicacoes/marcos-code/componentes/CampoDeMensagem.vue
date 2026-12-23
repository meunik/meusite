<script setup lang="ts">
import { useId, useTemplateRef } from 'vue'
import { comandos } from '@/cerebro'
import Botao from '@/componentes/base/Botao.vue'
import { useCampo } from '../composables/useCampo'
import ListaDeComandos from './ListaDeComandos.vue'

const { enviadas } = defineProps<{ enviadas: string[] }>()
const emit = defineEmits<{ enviar: [texto: string]; clicarEmEnviar: [] }>()

const DICAS = [['Enter', 'envia'], ['/', 'comandos'], ['↑', 'última mensagem']]
const idDaLista = `comandos-${useId()}`
const campo = useTemplateRef<HTMLInputElement>('campo')
const { texto, filtrados, escolhido, aoDigitar, aoTeclar, enviar, fecharLista } = useCampo({
  comandos: comandos(),
  enviadas: () => enviadas,
  enviar: (mensagem) => emit('enviar', mensagem)
})

defineExpose({ focar: () => campo.value?.focus({ preventScroll: true }) })
</script>

<template>
  <div class="relative shrink-0 px-3 pb-2.5 @min-[520px]:px-4">
    <ListaDeComandos
      v-if="filtrados.length"
      :id="idDaLista"
      :comandos="filtrados"
      :escolhido="escolhido"
      @escolher="enviar"
    />
    <!-- O campo ocupa a caixa inteira: o contorno de foco é o dele. A marca e o botão ficam por cima. -->
    <div class="relative flex items-center">
      <span class="pointer-events-none absolute left-3.25 font-bold text-texto-destaque" aria-hidden="true">&gt;</span>
      <!-- Menor que 16 px, o iOS dá zoom ao focar. -->
      <input
        ref="campo"
        v-model="texto"
        class="h-11 w-full rounded-medio border border-borda-secundaria bg-input pr-11 pl-[calc(--spacing(3)+2ch)] text-texto-titulo caret-destaque placeholder:text-terminal-suave focus-visible:-outline-offset-1 max-md:text-medio"
        type="text"
        data-foco-inicial
        placeholder="Pergunte algo ou digite /"
        aria-label="Mensagem para o Marcos Code"
        role="combobox"
        aria-autocomplete="list"
        :aria-expanded="filtrados.length > 0"
        :aria-controls="idDaLista"
        :aria-activedescendant="filtrados.length ? `${idDaLista}-${escolhido}` : undefined"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        enterkeyhint="send"
        @input="aoDigitar"
        @keydown="aoTeclar"
        @blur="fecharLista"
      >
      <Botao
        class="absolute! right-px size-10.5! text-icone-normal! hover:bg-transparent! hover:text-icone-ativo! focus-visible:-outline-offset-3"
        variante="fantasma"
        icone="lucide:corner-down-left"
        rotulo="Enviar"
        @click="enviar(); emit('clicarEmEnviar')"
      />
    </div>
    <p class="mt-2 flex flex-wrap gap-x-4 pl-0.5 text-mini/[1.6] text-terminal-suave max-md:hidden" aria-hidden="true">
      <span v-for="[tecla, efeito] in DICAS" :key="tecla"><kbd class="text-terminal-texto">{{ tecla }}</kbd> {{ efeito }}</span>
    </p>
  </div>
</template>
