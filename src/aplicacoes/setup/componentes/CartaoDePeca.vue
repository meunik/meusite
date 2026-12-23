<script setup lang="ts">
import Cartao from '@/componentes/base/Cartao.vue'
import Icone from '@/componentes/base/Icone.vue'
import Pares from '@/componentes/base/Pares.vue'
import type { Peca } from '../pecas'
import DesenhoDeMonitor from './DesenhoDeMonitor.vue'

/** Uma peça qualquer do setup: processador, monitor, disco, periférico... */
defineProps<{ peca: Peca; destacada: boolean }>()
</script>

<template>
  <!-- Destacada, o fundo fica rosado e o texto secundário escurece junto, para não perder contraste. -->
  <Cartao
    marca="li"
    class="relative overflow-hidden"
    :class="{ '[--texto-secundario:var(--texto-principal)]': destacada }"
    :data-item="peca.item"
    :data-destacada="destacada || undefined"
  >
    <span v-if="destacada" aria-hidden="true" class="absolute inset-0 flex items-center bg-ativo">
      <span class="h-10 w-1 rounded-r-pilula bg-destaque" />
    </span>
    <DesenhoDeMonitor v-if="peca.tela" :tela="peca.tela" class="relative" />
    <div class="relative flex min-w-0 gap-3">
      <Icone v-if="peca.icone" :nome="peca.icone" :tamanho="28" :class="peca.cor ?? 'text-icone-normal'" />
      <div class="min-w-0 flex-1 text-pequeno wrap-anywhere">
        <p v-if="peca.rotulo" class="text-texto-secundario">{{ peca.rotulo }}</p>
        <p class="text-medio font-semibold text-texto-titulo">{{ peca.nome }}</p>
        <p v-if="peca.detalhe" class="text-texto-secundario">{{ peca.detalhe }}</p>
        <Pares v-if="peca.pares.length" :itens="peca.pares" class="pt-1" />
      </div>
    </div>
  </Cartao>
</template>
