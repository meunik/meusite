<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount, nextTick } from 'vue'
import type { Curriculo } from '@/types/dominio'
import ModalDinamico from '@/components/common/ModalDinamico.vue'
import FolhaImpressao from './FolhaImpressao.vue'
import { LAYOUTS_IMPRESSAO, LAYOUT_PADRAO } from '@/composables/useCurriculoImpressao'

const props = defineProps<{
  aberto: boolean
  dados: Curriculo | null
}>()
const emit = defineEmits<{ fechar: [] }>()

const escolhido = ref(LAYOUT_PADRAO)
const imprimindo = ref(false)

const layoutAtual = computed(
  () => LAYOUTS_IMPRESSAO.find((l) => l.id === escolhido.value) || LAYOUTS_IMPRESSAO[0],
)

// Ao reabrir, volta para o layout padrão.
watch(
  () => props.aberto,
  (aberto) => {
    if (aberto) escolhido.value = LAYOUT_PADRAO
  },
)

const limpar = () => {
  imprimindo.value = false
  document.body.classList.remove('imprimindo-curriculo')
}

const imprimir = async () => {
  if (!props.dados) return
  imprimindo.value = true
  document.body.classList.add('imprimindo-curriculo')
  await nextTick()
  // dá um respiro para o layout/fontes assentarem antes do diálogo
  setTimeout(() => {
    window.print()
    emit('fechar')
  }, 60)
}

const aoDepoisImprimir = () => limpar()
window.addEventListener('afterprint', aoDepoisImprimir)
onBeforeUnmount(() => {
  window.removeEventListener('afterprint', aoDepoisImprimir)
  limpar()
})
</script>

<template>
  <ModalDinamico
    :aberto="aberto"
    titulo="Imprimir currículo"
    largura="min(960px, 94vw)"
    :mostrar-footer="true"
    @fechar="emit('fechar')"
    @cancelar="emit('fechar')"
    @confirmar="imprimir"
  >
    <p class="mip-intro">Escolha o layout. A pré-visualização abaixo é o que será enviado para a impressão.</p>

    <div v-if="dados" class="mip-grid">
      <button
        v-for="l in LAYOUTS_IMPRESSAO"
        :key="l.id"
        type="button"
        class="mip-card"
        :class="{ 'mip-card--sel': escolhido === l.id }"
        @click="escolhido = l.id"
        @dblclick="imprimir"
      >
        <div class="mip-thumb">
          <div class="mip-folha">
            <FolhaImpressao :layout="l.id" :dados="dados" />
          </div>
        </div>
        <div class="mip-legenda">
          <span class="mip-nome">
            {{ l.nome }}
            <span v-if="l.id === 'classico'" class="mip-tag">padrão</span>
          </span>
          <span class="mip-desc">{{ l.descricao }}</span>
        </div>
      </button>
    </div>

    <template #footer>
      <button type="button" class="mip-btn mip-btn--sec" @click="emit('fechar')">Cancelar</button>
      <button type="button" class="mip-btn mip-btn--pri" :disabled="!dados" @click="imprimir">
        Imprimir — {{ layoutAtual.nome }}
      </button>
    </template>
  </ModalDinamico>

  <Teleport to="body">
    <div v-if="dados && imprimindo" class="curriculo-print-root">
      <FolhaImpressao :layout="escolhido" :dados="dados" />
    </div>
  </Teleport>
</template>

<style scoped>
.mip-intro { font-size: 12px; color: var(--texto-secundario, #9aa); margin: 0 0 12px; }
.mip-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;
}
.mip-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px;
  background: transparent;
  border: 1px solid var(--borda-principal, #333);
  border-radius: 8px;
  cursor: pointer;
  text-align: left;
  transition: border-color 0.15s, background 0.15s;
}
.mip-card:hover { background: var(--hover, rgba(255, 255, 255, 0.04)); }
.mip-card--sel {
  border-color: #3b82f6;
  box-shadow: 0 0 0 1px #3b82f6 inset;
}
.mip-thumb {
  width: 100%;
  aspect-ratio: 210 / 297;
  overflow: hidden;
  border-radius: 4px;
  background: #fff;
  border: 1px solid rgba(0, 0, 0, 0.15);
}
.mip-folha {
  width: 793.7px;
  transform: scale(calc(184 / 793.7));
  transform-origin: top left;
  pointer-events: none;
}
.mip-legenda { display: flex; flex-direction: column; gap: 2px; }
.mip-nome {
  font-size: 13px;
  font-weight: 600;
  color: var(--texto-principal, #ddd);
  display: flex;
  align-items: center;
  gap: 6px;
}
.mip-tag {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 1px 5px;
  border-radius: 4px;
  background: rgba(59, 130, 246, 0.2);
  color: #60a5fa;
}
.mip-desc { font-size: 11px; color: var(--texto-secundario, #9aa); line-height: 1.35; }
.mip-btn {
  padding: 8px 14px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  border: 1px solid transparent;
}
.mip-btn--sec {
  background: transparent;
  border-color: var(--borda-principal, #444);
  color: var(--texto-principal, #ddd);
}
.mip-btn--pri { background: #2563eb; color: #fff; }
.mip-btn--pri:disabled { opacity: 0.5; cursor: not-allowed; }
</style>

<style>
/* Regras globais de impressão do currículo. */
.curriculo-print-root {
  display: none;
}
@media print {
  body.imprimindo-curriculo > #app {
    display: none !important;
  }
  body.imprimindo-curriculo .curriculo-print-root {
    display: block !important;
  }
  @page {
    size: A4;
    margin: 0;
  }
}
</style>
