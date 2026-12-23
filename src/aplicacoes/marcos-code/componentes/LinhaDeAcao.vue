<script setup lang="ts">
import type { AcaoFeita } from '@/stores/conversa'
import LinhaMarcada from './LinhaMarcada.vue'

/** O que o chat fez no sistema, e o que o sistema respondeu. */
defineProps<{ feita: AcaoFeita }>()
</script>

<template>
  <div class="mt-2.5">
    <LinhaMarcada marca="●" :tom="feita.resultado.ok ? 'sucesso' : 'erro'" class="font-semibold text-texto-titulo">
      {{ feita.acao.rotulo || feita.acao.tipo }}
    </LinhaMarcada>
    <LinhaMarcada marca="⎿" tom="herdado" larga class="pl-[2ch]" :class="feita.resultado.ok ? 'text-terminal-suave' : 'text-erro'">
      {{ feita.resultado.detalhe }}
    </LinhaMarcada>
  </div>
</template>
