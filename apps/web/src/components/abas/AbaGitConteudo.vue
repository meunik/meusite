<script setup lang="ts">
import { ref } from 'vue'

// Painel DECORATIVO — imita o "Controle de Código-Fonte" do VS Code.
// Não reflete o estado real de nenhum repositório git. Ver issue 014.
const alteracoes = ref([
  { tipo: 'M', arquivo: 'src/components/Main.vue' },
  { tipo: 'A', arquivo: 'src/components/PainelLateral.vue' },
  { tipo: 'M', arquivo: 'src/composables/useAbas.ts' }
])
</script>

<template>
  <div class="py-2 text-texto-principal">
    <div class="mb-3 px-3 text-[11px] text-texto-secundario italic">
      Painel ilustrativo — não faz git de verdade.
    </div>
    <div>
      <div class="px-2 text-[11px] font-semibold text-texto-secundario uppercase tracking-wider">ALTERAÇÕES</div>
      <div v-if="alteracoes.length === 0" class="px-3 text-texto-secundario text-[13px] text-center">
        Nenhuma alteração
      </div>
      <div v-for="(item, indice) in alteracoes" :key="indice" class="py-1.5 px-4 flex items-center gap-2 text-[13px] hover:bg-hover">
        <span class="w-4 shrink-0 text-center text-texto-secundario">{{ item.tipo }}</span>
        <span class="flex-1 tresPontinhos min-w-0">{{ item.arquivo }}</span>
      </div>
    </div>
  </div>
</template>
