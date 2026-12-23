<script setup lang="ts">
import { ref } from 'vue'
import { DADOS } from '@/dados'
import { enderecoSeguro } from '@/utilitarios/endereco'

const { tamanho = 112 } = defineProps<{ tamanho?: number }>()

const pessoa = DADOS.curriculo.informacoesPessoais
const foto = enderecoSeguro(pessoa.foto, ['https:'])
const iniciais = pessoa.nome.split(/\s+/).map((parte) => parte.charAt(0)).slice(0, 2).join('').toUpperCase()
const falhou = ref(!foto)
const carregou = ref(false)
</script>

<template>
  <span
    class="inline-grid shrink-0 place-items-center overflow-hidden rounded-pilula bg-primario font-semibold text-primario-texto select-none *:[grid-area:1/1]"
    :style="{ width: `${tamanho}px`, height: `${tamanho}px`, fontSize: `${tamanho * 0.38}px` }"
    role="img"
    :aria-label="`Foto de ${pessoa.nome}`"
  >
    <!-- As iniciais ficam por baixo: aparecem até a foto chegar, e de vez se ela falhar. -->
    <span aria-hidden="true">{{ iniciais }}</span>
    <img
      v-if="!falhou"
      :src="foto"
      alt=""
      class="size-full object-cover transition-opacity duration-(--duracao-media)"
      :class="{ 'opacity-0': !carregou }"
      draggable="false"
      referrerpolicy="no-referrer"
      @load="carregou = true"
      @error="falhou = true"
    />
  </span>
</template>
