<script setup lang="ts">
import Icone from '@/componentes/base/Icone.vue'
import { useMenu } from './useMenu'
import { useMoldura } from './useMoldura'

const pele = useMoldura()
const { aberto, alternarMenu } = useMenu()
</script>

<template>
  <button
    id="botao-de-menu"
    type="button"
    data-abre-menu
    aria-label="Aplicativos"
    title="Aplicativos"
    aria-haspopup="menu"
    :aria-expanded="aberto"
    class="grid size-10 shrink-0 place-items-center rounded-medio text-texto-titulo transition-colors duration-(--duracao-rapida) hover:bg-hover max-md:size-11"
    :class="{ 'bg-ativo': aberto }"
    @click="alternarMenu"
  >
    <Icone :nome="pele.botaoDeMenu.icone" :tamanho="26" />
  </button>
</template>
