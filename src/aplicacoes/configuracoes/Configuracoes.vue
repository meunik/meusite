<script setup lang="ts">
import { computed, onMounted, useTemplateRef, watch } from 'vue'
import SecaoDeOpcoes from '@/componentes/base/SecaoDeOpcoes.vue'
import PapelDeParede from '@/componentes/sistema/PapelDeParede.vue'
import { usePele } from '@/composables/usePele'
import { usePreferenciasStore } from '@/stores/preferencias'
import type { ArgsApp } from '@/tipos/sistema'
import MiniaturaDaTela from './componentes/MiniaturaDaTela.vue'
import { ehAba, opcoesDePapel, opcoesDeSistema, opcoesDeTema, peleDaOpcao } from './opcoes'

const { args } = defineProps<{ args: ArgsApp }>()

const preferencias = usePreferenciasStore()
const pele = usePele()
const raiz = useTemplateRef<HTMLElement>('raiz')
const aba = computed(() => (ehAba(args.aba) ? args.aba : null))

/** Rola só a janela (`scrollIntoView` rolaria também o que está em volta) e foca a opção em uso. */
function irParaAba() {
  const secao = aba.value && raiz.value?.querySelector<HTMLElement>(`[data-aba="${aba.value}"]`)
  if (!raiz.value || !secao) return
  raiz.value.scrollTop = secao.offsetTop - 16
  secao.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true })
}

onMounted(irParaAba)
watch(() => args, irParaAba, { flush: 'post' })
</script>

<template>
  <div ref="raiz" class="rolagem relative h-full min-h-0 flex-1 p-4">
    <div class="mx-auto flex max-w-180 flex-col gap-6">
      <SecaoDeOpcoes
        data-aba="tema"
        titulo="Tema"
        icone="lucide:palette"
        :colunas="2"
        :opcoes="opcoesDeTema"
        :atual="preferencias.tema"
        :foco-inicial="aba === null || aba === 'tema'"
        @escolher="preferencias.definirTema"
      >
        <template #previa="{ id }"><MiniaturaDaTela :tema="id" :papel="preferencias.papel" :pele="pele" /></template>
      </SecaoDeOpcoes>

      <SecaoDeOpcoes
        data-aba="papel"
        titulo="Papel de parede"
        icone="lucide:image"
        :colunas="3"
        :opcoes="opcoesDePapel"
        :atual="preferencias.papel"
        :foco-inicial="aba === 'papel'"
        @escolher="preferencias.definirPapel"
      >
        <template #previa="{ id }"><PapelDeParede :id="id" miniatura /></template>
      </SecaoDeOpcoes>

      <SecaoDeOpcoes
        data-aba="sistema"
        titulo="Sistema"
        icone="lucide:monitor"
        :colunas="4"
        :opcoes="opcoesDeSistema"
        :atual="preferencias.preferenciaDePele"
        :foco-inicial="aba === 'sistema'"
        @escolher="preferencias.definirPele"
      >
        <template #previa="{ id }">
          <MiniaturaDaTela :tema="preferencias.tema" :papel="preferencias.papel" :pele="peleDaOpcao(id)" />
        </template>
      </SecaoDeOpcoes>

      <p class="text-mini text-texto-secundario">As escolhas ficam guardadas neste navegador.</p>
    </div>
  </div>
</template>
