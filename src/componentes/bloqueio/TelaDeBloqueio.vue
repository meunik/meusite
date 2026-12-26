<script setup lang="ts">
import { computed } from 'vue'
import PapelDeParede from '@/componentes/sistema/PapelDeParede.vue'
import Relogio from '@/componentes/sistema/Relogio.vue'
import { useAmbiente } from '@/composables/useAmbiente'
import { usePele } from '@/composables/usePele'
import { useBloqueioStore } from '@/stores/bloqueio'
import { usePreferenciasStore } from '@/stores/preferencias'
import { ARRANJOS, SAIDAS } from './arranjos'
import PerfilDoBloqueio from './PerfilDoBloqueio.vue'
import { useDestravar } from './useDestravar'
import { useArrastarParaSair } from './useArrastarParaSair'

const bloqueio = useBloqueioStore()
const preferencias = usePreferenciasStore()
const pele = usePele()
const { ehCelular, movimento } = useAmbiente()
const { aoClicar } = useDestravar()
const { deslocamento, iniciar } = useArrastarParaSair()

const arranjo = computed(() => ARRANJOS[pele.value.bloqueio.relogio])
const disposicao = computed(() => {
  if (pele.value.bloqueio.arranjo === 'centro') return 'cartao'
  return pele.value.bloqueio.relogio === 'grande-embaixo' ? 'lado' : 'centro'
})
const dica = computed(() => {
  if (pele.value.celular) return 'Deslize para cima para entrar'
  return ehCelular.value ? 'Toque na tela para entrar' : 'Clique ou aperte uma tecla para entrar'
})
/** Voltando para cima depois de uma puxada curta, ela já não está no dedo: vai com transição. */
const comODedo = computed(() => (deslocamento.value === null
  ? undefined
  : { translate: `0 ${deslocamento.value}px`, transitionDuration: bloqueio.descida === 0 ? undefined : '0s' }))
/** A tela que volta ao lugar depois de uma puxada curta também termina uma transição. */
function aoTerminar() {
  if (bloqueio.estado === 'destravando') bloqueio.concluir()
}
const saida = computed(() => {
  if (bloqueio.estado !== 'destravando') return { tela: '', conteudo: '' }
  return SAIDAS[movimento.value === 'normal' ? pele.value.bloqueio.saida : 'so-opacidade']
})
</script>

<template>
  <section
    class="absolute inset-0 z-(--z-bloqueio) cursor-default overflow-hidden will-change-[translate] transition-[opacity,translate] duration-(--duracao-bloqueio) ease-saida select-none"
    :class="saida.tela"
    :style="comODedo"
    aria-label="Tela de bloqueio"
    @click="pele.celular || aoClicar($event)"
    @pointerdown="pele.celular && iniciar($event)"
    @transitionend.self="aoTerminar"
  >
    <!-- Só um leve desfoque, numa camada própria e parada: o papel continua reconhecível e o texto se destaca dele. -->
    <PapelDeParede :id="preferencias.papel" class="scale-102 blur-[2px]" />
    <div class="absolute inset-0 bg-papel-1/20" />

    <div class="rolagem relative size-full transition-[opacity,scale,translate] duration-[calc(var(--duracao-bloqueio)*0.5)] ease-saida" :class="[saida.conteudo, pele.celular && 'touch-pinch-zoom']">
      <div class="flex min-h-full flex-col items-center gap-8 px-6 py-10" :class="arranjo.tela">
        <Relogio com-data class="chegada sobre-papel text-center leading-none tabular-nums [&>span]:mt-2 [&>span]:text-medio [&>span]:font-normal" :class="arranjo.relogio" />
        <PerfilDoBloqueio :disposicao="disposicao" class="chegada my-auto" :class="arranjo.perfil" />
        <p class="chegada sobre-papel text-corpo" :class="arranjo.dica">
          {{ dica }}
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.chegada { animation: chegar var(--duracao-bloqueio) var(--ease-entrada) backwards; }
/* A abertura ainda cobre tudo: o relógio e o perfil esperam para chegar enquanto ela sai. */
:global(html[data-abertura="aberta"] .chegada) { animation-play-state: paused; }
@keyframes chegar {
  from { opacity: 0; transform: translateY(16px); }
}
</style>
