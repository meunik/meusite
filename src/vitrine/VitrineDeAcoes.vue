<script setup lang="ts">
import { ref } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import CaixaDeMarcar from '@/componentes/base/CaixaDeMarcar.vue'
import Campo from '@/componentes/base/Campo.vue'
import Secao from '@/componentes/base/Secao.vue'

const variantes = ['neutro', 'primario', 'fantasma'] as const
const tamanhos = ['medio', 'pequeno'] as const
const texto = ref('')
const nome = ref('Texto digitado')
const enviados = ref(0)
const ligado = ref(true)
const marcada = ref(true)
const outra = ref(false)
</script>

<template>
  <Secao titulo="Botao, Campo e CaixaDeMarcar" icone="lucide:mouse-pointer-click">
    <div class="flex flex-col gap-4">
      <div v-for="tamanho in tamanhos" :key="tamanho" class="flex flex-wrap items-center gap-2">
        <Botao v-for="variante in variantes" :key="variante" :variante="variante" :tamanho="tamanho" icone="lucide:printer">
          {{ variante }}
        </Botao>
        <Botao v-for="variante in variantes" :key="variante" :variante="variante" :tamanho="tamanho" icone="lucide:x" rotulo="Fechar" />
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <Botao :ativo="ligado" @click="ligado = !ligado">Liga e desliga</Botao>
        <Botao desativado>Desativado</Botao>
        <Botao href="https://github.com/meunik" icone="lucide:external-link">Com href</Botao>
        <Botao href="javascript:alert(1)">href recusado</Botao>
      </div>
      <Campo v-model="texto" rotulo="Pesquisar" dica="Com dica" icone="lucide:search" tipo="search" @enviar="enviados++" @cancelar="texto = ''">
        <template #depois><Botao tamanho="pequeno" variante="fantasma" icone="lucide:corner-down-left" rotulo="Enviar" @click="enviados++" /></template>
      </Campo>
      <Campo v-model="nome" :rotulo="`Com rótulo visível (enviados: ${enviados})`" :maximo="60" />
      <div class="flex gap-4">
        <CaixaDeMarcar v-model="marcada" rotulo="Marcada" />
        <CaixaDeMarcar v-model="outra" rotulo="Desmarcada" />
      </div>
    </div>
  </Secao>
</template>
