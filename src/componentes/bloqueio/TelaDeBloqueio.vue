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
import { usePuxar } from './usePuxar'

const bloqueio = useBloqueioStore()
const preferencias = usePreferenciasStore()
const pele = usePele()
const { ehCelular, movimento } = useAmbiente()
const { aoClicar } = useDestravar()
const { puxada, iniciar } = usePuxar(bloqueio.destravar)

const arranjo = computed(() => ARRANJOS[pele.value.bloqueio.relogio])
const disposicao = computed(() => {
  if (pele.value.bloqueio.arranjo === 'centro') return 'cartao'
  return pele.value.bloqueio.relogio === 'grande-embaixo' ? 'lado' : 'centro'
})
const dica = computed(() => {
  if (pele.value.celular) return 'Deslize para cima para entrar'
  return ehCelular.value ? 'Toque na tela para entrar' : 'Clique ou aperte uma tecla para entrar'
})
/** O dedo leva o que vai sair: a tela inteira ou só o que está escrito nela. */
const inteira = computed(() => pele.value.bloqueio.saida === 'subir-inteira')
const comODedo = computed(() => (puxada.value ? { translate: `0 ${-puxada.value}px`, transitionDuration: '0s' } : {}))
/** A tela que volta ao lugar depois de uma puxada curta também termina uma transição. */
function aoTerminar() {
  if (bloqueio.estado === 'destravando') bloqueio.concluir()
}
const saida = computed(() => {
  if (bloqueio.estado === 'bloqueada') return { tela: '', conteudo: '' }
  return SAIDAS[movimento.value === 'normal' ? pele.value.bloqueio.saida : 'so-opacidade']
})
</script>

<template>
  <section
    class="absolute inset-0 z-(--z-bloqueio) cursor-default overflow-hidden transition-[opacity,translate] duration-(--duracao-bloqueio) ease-saida select-none"
    :class="saida.tela"
    :style="inteira ? comODedo : undefined"
    aria-label="Tela de bloqueio"
    @click="aoClicar"
    @pointerdown="pele.celular && iniciar($event)"
    @transitionend.self="aoTerminar"
  >
    <!-- Só um leve desfoque, numa camada própria e parada: o papel continua reconhecível e o texto se destaca dele. -->
    <PapelDeParede :id="preferencias.papel" class="scale-102 blur-[2px]" />
    <div class="absolute inset-0 bg-papel-1/20" />

    <div class="rolagem relative size-full transition-[opacity,scale,translate] duration-[calc(var(--duracao-bloqueio)*0.5)] ease-saida" :class="[saida.conteudo, pele.celular && '[@media(height>=640px)]:touch-pinch-zoom']" :style="inteira ? undefined : comODedo">
      <div class="flex min-h-full flex-col items-center gap-8 px-6 py-10" :class="arranjo.tela">
        <Relogio com-data :em-duas-linhas="pele.bloqueio.relogio === 'gigante'" class="chegada sobre-papel text-center leading-none tabular-nums [&>span]:mt-2 [&>span]:text-medio [&>span]:font-normal" :class="arranjo.relogio" />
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
@keyframes chegar {
  from { opacity: 0; transform: translateY(16px); }
}
</style>
