<script setup lang="ts">
import Icone from './Icone.vue'
import type { TipoDeAviso } from '@/tipos/sistema'

defineProps<{ tipo: TipoDeAviso; texto: string }>()
defineSlots<{ default?(): unknown }>()

const SINAIS: Record<TipoDeAviso, { icone: string; cor: string }> = {
  info: { icone: 'lucide:info', cor: 'text-info' },
  sucesso: { icone: 'lucide:circle-check', cor: 'text-sucesso' },
  aviso: { icone: 'lucide:triangle-alert', cor: 'text-aviso' },
  erro: { icone: 'lucide:circle-x', cor: 'text-erro' }
}
</script>

<template>
  <div class="flex items-center gap-3 rounded-grande bg-cartao px-4 py-3 text-texto-principal">
    <Icone :nome="SINAIS[tipo].icone" :tamanho="20" :class="SINAIS[tipo].cor" />
    <p class="min-w-0 flex-1 wrap-anywhere">{{ texto }}</p>
    <slot />
  </div>
</template>
