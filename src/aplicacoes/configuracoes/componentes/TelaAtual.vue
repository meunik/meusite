<script setup lang="ts">
import { computed } from 'vue'
import Pares from '@/componentes/base/Pares.vue'
import { fundos } from '@/sistema/fundos'
import { papeis } from '@/sistema/papeis'
import { temas } from '@/sistema/temas'
import { useTelaAtual } from '../useTelaAtual'
import MiniaturaDaTela from './MiniaturaDaTela.vue'

/** A área de trabalho como está, no alto das páginas de aparência. */
const tela = useTelaAtual()

const nomeDe = (lista: readonly { id: string; nome: string }[], id: string) => lista.find((item) => item.id === id)?.nome ?? id
const resumo = computed<[string, string][]>(() => [
  ['Sistema', tela.value.pele.nome],
  ['Tema', nomeDe(temas, tela.value.tema)],
  ['Fundo', nomeDe(fundos, tela.value.fundo)],
  ['Papel de parede', nomeDe(papeis, tela.value.papel)]
])
</script>

<template>
  <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
    <span class="relative block aspect-16/10 w-60 shrink-0 overflow-hidden rounded-grande bg-campo [clip-path:inset(0_round_var(--radius-grande))]">
      <MiniaturaDaTela v-bind="tela" />
    </span>
    <Pares :itens="resumo" class="text-pequeno" />
  </div>
</template>
