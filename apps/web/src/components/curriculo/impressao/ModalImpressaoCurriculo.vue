<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount, nextTick } from 'vue'
import type { Curriculo } from '@/types/dominio'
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

watch(
  () => props.aberto,
  (aberto) => {
    if (aberto) escolhido.value = LAYOUT_PADRAO
  },
)

const fechar = () => emit('fechar')

const limpar = () => {
  imprimindo.value = false
  document.body.classList.remove('imprimindo-curriculo')
}

const imprimir = async () => {
  if (!props.dados) return
  imprimindo.value = true
  document.body.classList.add('imprimindo-curriculo')
  // fecha o modal ANTES de abrir a impressão (senão ele aparece por cima)
  emit('fechar')
  await nextTick()
  // dá tempo do FolhaImpressao medir e aplicar o ajuste de 1 página
  setTimeout(() => window.print(), 320)
}

const aoTecla = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && props.aberto) fechar()
}
const aoDepoisImprimir = () => limpar()
window.addEventListener('afterprint', aoDepoisImprimir)
window.addEventListener('keydown', aoTecla)
onBeforeUnmount(() => {
  window.removeEventListener('afterprint', aoDepoisImprimir)
  window.removeEventListener('keydown', aoTecla)
  limpar()
})
</script>

<template>
  <Teleport to="body">
    <div v-if="aberto" class="mip-overlay" @click.self="fechar">
      <div class="mip-modal" role="dialog" aria-label="Imprimir currículo">
        <header class="mip-head">
          <span>Imprimir currículo</span>
          <button class="mip-x" type="button" title="Fechar" @click="fechar">✕</button>
        </header>

        <div class="mip-body">
          <div v-if="dados" class="mip-conteudo">
            <!-- ESQUERDA: os 6 modelos (idênticos à 1ª versão) -->
            <div class="mip-grid">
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

            <!-- DIREITA: pré-visualização grande do modelo selecionado (só desktop) -->
            <div class="mip-lado" aria-hidden="true">
              <div class="mip-grande">
                <FolhaImpressao :layout="escolhido" :dados="dados" />
              </div>
            </div>
          </div>
        </div>

        <footer class="mip-foot">
          <button type="button" class="mip-btn mip-btn--sec" @click="fechar">Cancelar</button>
          <button
            type="button"
            class="mip-btn mip-btn--pri"
            :disabled="!dados"
            @click="imprimir"
          >
            Imprimir — {{ layoutAtual.nome }}
          </button>
        </footer>
      </div>
    </div>

    <div v-if="dados && imprimindo" class="curriculo-print-root">
      <FolhaImpressao :layout="escolhido" :dados="dados" />
    </div>
  </Teleport>
</template>

<style scoped>
.mip-overlay {
  position: fixed;
  inset: 0;
  z-index: 9998;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  background: rgba(0, 0, 0, 0.66);
  backdrop-filter: blur(2px);
}
.mip-modal {
  display: flex;
  flex-direction: column;
  width: min(1180px, 96vw);
  max-height: 94vh;
  background: var(--secundario, #1e1e1e);
  color: var(--texto-principal, #ddd);
  border: 1px solid var(--borda-principal, #333);
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.5);
}

/* header e footer enxutos */
.mip-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 600;
  border-bottom: 1px solid var(--borda-principal, #333);
}
.mip-x {
  background: transparent;
  border: none;
  color: var(--icone-normal, #999);
  cursor: pointer;
  font-size: 13px;
  line-height: 1;
  padding: 4px;
  border-radius: 4px;
}
.mip-x:hover {
  color: var(--icone-hover, #fff);
  background: var(--hover, rgba(255, 255, 255, 0.06));
}
.mip-foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 6px 12px;
  border-top: 1px solid var(--borda-principal, #333);
}
.mip-btn {
  padding: 5px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
}
.mip-btn--sec {
  background: transparent;
  border-color: var(--borda-principal, #444);
  color: var(--texto-principal, #ddd);
}
.mip-btn--pri {
  background: #2563eb;
  color: #fff;
}
.mip-btn--pri:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.mip-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 12px;
}
.mip-conteudo {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 420px;
  gap: 16px;
  align-items: start;
}

/* ---- ESQUERDA: modelos — sempre 3 colunas (2 fileiras) ---- */
.mip-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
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
.mip-card:hover {
  background: var(--hover, rgba(255, 255, 255, 0.04));
}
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
  container-type: inline-size;
}
/* a folha tem largura fixa de A4 (793.7px); o container-query encaixa ela na
   largura real do card, seja qual for o número de colunas / breakpoint */
.mip-folha {
  width: 793.7px;
  transform: scale(calc(100cqw / 793.7px));
  transform-origin: top left;
  pointer-events: none;
}
.mip-legenda {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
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
.mip-desc {
  font-size: 11px;
  color: var(--texto-secundario, #9aa);
  line-height: 1.35;
}

/* ---- DIREITA: pré-visualização grande ---- */
.mip-lado {
  position: sticky;
  top: 0;
  width: 420px;
  height: calc(1123px * 420 / 794); /* A4 já escalado ≈ 594px */
  overflow: hidden;
  border-radius: 4px;
  background: #fff;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.18);
  container-type: inline-size;
}
.mip-grande {
  width: 794px;
  transform: scale(calc(100cqw / 794px));
  transform-origin: top left;
  pointer-events: none;
}

/* sem espaço para a pré-visualização grande → só os modelos, ainda 3 colunas (2 fileiras) */
@media (max-width: 1120px) {
  .mip-conteudo {
    grid-template-columns: 1fr;
  }
  .mip-lado {
    display: none;
  }
}

/* celular → 1 modelo por linha (card com largura contida p/ não virar página gigante) */
@media (max-width: 620px) {
  .mip-grid {
    grid-template-columns: 1fr;
    justify-items: center;
  }
  .mip-card {
    width: 100%;
    max-width: 340px;
  }
}
</style>

<style>
/* Fora da impressão o container fica renderizado (para o FolhaImpressao medir e
   calcular o ajuste de 1 página), mas jogado para fora da tela. */
.curriculo-print-root {
  position: fixed;
  left: -12000px;
  top: 0;
  width: 210mm;
  background: #fff;
}
@media print {
  html,
  body.imprimindo-curriculo {
    background: #fff !important;
  }
  body.imprimindo-curriculo > #app,
  body.imprimindo-curriculo .mip-overlay {
    display: none !important;
  }
  body.imprimindo-curriculo .curriculo-print-root {
    position: static;
    left: auto;
    top: auto;
    background: #fff;
  }
  @page {
    size: A4;
    margin: 0;
  }
}
</style>
