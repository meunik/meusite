<script setup lang="ts">
import type { Turno } from '@/stores/conversa'
import Fala from './Fala.vue'
import LinhaDeAcao from './LinhaDeAcao.vue'
import LinhaMarcada from './LinhaMarcada.vue'
import Sugestoes from './Sugestoes.vue'

/** O que o visitante disse e o que veio em resposta. */
defineProps<{ turno: Turno; comSugestoes: boolean }>()
const emit = defineEmits<{ sugerir: [frase: string] }>()
</script>

<template>
  <article class="mt-5" :data-turno="turno.id">
    <LinhaMarcada marca=">" class="rounded-pequeno bg-linha-ativa px-2.5 py-1.5 text-texto-titulo @min-[520px]:-mx-2.5">
      <span class="so-leitores">Você: </span><span class="whitespace-pre-wrap">{{ turno.texto }}</span>
    </LinhaMarcada>

    <p v-if="turno.etapa === 'pensando'" class="mt-2.5 flex items-center text-terminal-suave">
      <span class="pisca-sem-parar mr-[1ch] h-[1.1em] w-[1ch] bg-destaque" aria-hidden="true" />Pensando…
    </p>

    <template v-if="turno.desfecho">
      <LinhaDeAcao v-for="(feita, indice) in turno.desfecho.feitas" :key="indice" :feita="feita" />
      <LinhaMarcada v-if="turno.desfecho.fala.length" marca="●" class="mt-2.5">
        <Fala :blocos="turno.desfecho.fala" />
      </LinhaMarcada>
      <Sugestoes
        v-if="comSugestoes && turno.desfecho.resposta.sugestoes.length"
        class="pl-[2ch]"
        :frases="turno.desfecho.resposta.sugestoes"
        @escolher="emit('sugerir', $event)"
      />
    </template>
  </article>
</template>

<style scoped src="./piscar.css"></style>
