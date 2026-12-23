<script setup lang="ts">
import Etiqueta from '@/componentes/base/Etiqueta.vue'
import { acharApp } from '@/sistema/registro'
import { useJanelasStore } from '@/stores/janelas'
import { FRASES_DO_README } from '../arquivos/readme'

const janelas = useJanelasStore()
const temChat = acharApp('marcos-code') !== null
</script>

<template>
  <div v-if="temChat" class="flex flex-wrap items-center gap-2">
    <span class="text-pequeno text-texto-secundario">Enviar ao Marcos Code:</span>
    <Etiqueta v-for="frase in FRASES_DO_README" :key="frase" clicavel icone="app:marcos-code" @click="janelas.abrir('marcos-code', { comandos: [frase] })">
      {{ frase }}
    </Etiqueta>
  </div>
</template>
