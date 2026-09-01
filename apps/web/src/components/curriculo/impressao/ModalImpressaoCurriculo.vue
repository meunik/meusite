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
  await nextTick()
  // dá tempo do FolhaImpressao medir e aplicar o ajuste de 1 página
  setTimeout(() => {
    window.print()
    emit('fechar')
  }, 320)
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
            <!-- pré-visualização grande (esquerda) — só desktop -->
            <div class="mip-lado" aria-hidden="true">
              <div class="mip-grande">
                <FolhaImpressao :layout="escolhido" :dados="dados" />
              </div>
            </div>

            <!-- cartões -->
            <div class="mip-cards">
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
                  <div class="mip-mini">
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

            <!-- pré-visualização grande (direita) — só desktop -->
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
  width: min(1240px, 96vw);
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

/* corpo ocupa o máximo possível */
.mip-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 10px;
}
.mip-conteudo {
  display: grid;
  grid-template-columns: 380px minmax(0, 1fr) 380px;
  gap: 14px;
  align-items: start;
  justify-items: center;
}

/* pré-visualização GRANDE do layout selecionado (um de cada lado dos cards) */
.mip-lado {
  width: 380px;
  height: calc(1123px * 380 / 794); /* altura do A4 já escalado (~537px) */
  overflow: hidden;
  border-radius: 4px;
  background: #fff;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.18);
}
.mip-grande {
  width: 794px;
  transform: scale(calc(380 / 794));
  transform-origin: top left;
  pointer-events: none;
}

/* cartões (coluna central, compacta) */
.mip-cards {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  align-content: start;
  width: 100%;
}
.mip-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 6px;
  background: transparent;
  border: 1px solid var(--borda-principal, #333);
  border-radius: 8px;
  cursor: pointer;
  text-align: left;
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
  border-radius: 3px;
  background: #fff;
  border: 1px solid rgba(0, 0, 0, 0.15);
  container-type: inline-size;
}
.mip-mini {
  width: 794px;
  transform: scale(calc(100cqw / 794));
  transform-origin: top left;
  pointer-events: none;
}
.mip-legenda {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.mip-nome {
  font-size: 12px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 5px;
}
.mip-tag {
  font-size: 9px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  padding: 1px 4px;
  border-radius: 4px;
  background: rgba(59, 130, 246, 0.2);
  color: #60a5fa;
}
.mip-desc {
  font-size: 10px;
  color: var(--texto-secundario, #9aa);
  line-height: 1.3;
}

/* mobile: só os cartões */
@media (max-width: 1080px) {
  .mip-conteudo {
    grid-template-columns: 1fr;
  }
  .mip-lado {
    display: none;
  }
  .mip-cards {
    grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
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
  body.imprimindo-curriculo > #app {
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
