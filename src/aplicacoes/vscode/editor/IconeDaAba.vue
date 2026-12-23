<script setup lang="ts">
import Icone from '@/componentes/base/Icone.vue'
import type { Aba } from '../tipos'

defineProps<{ aba: Pick<Aba, 'icone' | 'imagem'> }>()
</script>

<template>
  <img v-if="aba.imagem" :src="aba.icone" alt="" draggable="false" class="size-4 shrink-0 rounded-pequeno bg-imagem object-contain" />
  <Icone v-else :nome="aba.icone" :tamanho="16" />
</template>
