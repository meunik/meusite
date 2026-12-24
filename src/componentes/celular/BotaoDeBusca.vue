<script setup lang="ts">
import Icone from '@/componentes/base/Icone.vue'
import { useMenu } from '@/componentes/sistema/useMenu'

/** Abre a lista de aplicativos já com o cursor na busca. */
const { formato } = defineProps<{ formato: 'campo' | 'pilula' }>()

const { aberto, alternarMenu } = useMenu()
const FORMATOS = {
  campo: { botao: 'order-last h-13 w-full gap-3 px-5 text-medio', icone: 20 },
  pilula: { botao: 'h-8 gap-1.5 self-center px-3.5 text-pequeno after:absolute after:-inset-2', icone: 13 }
}
</script>

<template>
  <button
    type="button"
    data-abre-menu
    aria-haspopup="dialog"
    :aria-expanded="aberto"
    class="relative flex shrink-0 items-center rounded-pilula bg-menu text-texto-principal shadow-leve vidro"
    :class="FORMATOS[formato].botao"
    @click="alternarMenu"
  >
    <Icone nome="lucide:search" :tamanho="FORMATOS[formato].icone" />
    {{ formato === 'campo' ? 'Buscar aplicativos' : 'Buscar' }}
  </button>
</template>
