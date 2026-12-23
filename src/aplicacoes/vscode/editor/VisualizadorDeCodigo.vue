<script setup lang="ts">
import CodigoColorido from '@/componentes/conteudo/CodigoColorido.vue'
import type { Aba } from '../tipos'
import { extensaoDe } from './linguagens'

defineProps<{ aba: Aba; texto: string }>()
</script>

<template>
  <CodigoColorido :codigo="texto" :linguagem="extensaoDe(aba.titulo)" class="min-h-0 flex-1 -outline-offset-2" />
</template>
