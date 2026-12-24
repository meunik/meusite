<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { adiantarAplicacoes } from '@/arranque/adiantar'
import { iniciar } from '@/arranque/iniciar'
import TelaDeBloqueio from '@/componentes/bloqueio/TelaDeBloqueio.vue'
import AreaDeTrabalho from '@/componentes/sistema/AreaDeTrabalho.vue'
import PapelDeParede from '@/componentes/sistema/PapelDeParede.vue'
import { useAtalhos } from '@/composables/useAtalhos'
import { useAmbiente } from '@/composables/useAmbiente'
import { usePele } from '@/composables/usePele'
import { useBloqueioStore } from '@/stores/bloqueio'
import { usePreferenciasStore } from '@/stores/preferencias'

const abrirPedidos = iniciar(location.search, location.pathname)
const bloqueio = useBloqueioStore()
const preferencias = usePreferenciasStore()
const { movimento } = useAmbiente()
const pele = usePele()
useAtalhos()

/**
 * Por baixo do bloqueio a área já está montada e com as janelas abertas: a passagem só a revela.
 * Ela entra um pouco depois de o perfil começar a sair, para os dois textos não se misturarem. Nas peles de celular o
 * bloqueio é uma folha que sobe inteira com o dedo, e a área já está à mostra por baixo.
 */
const escondida = computed(() =>
  bloqueio.estado === 'bloqueada' && !pele.value.celular && ['invisible opacity-0', movimento.value === 'normal' && 'scale-97']
)
onMounted(async () => {
  await abrirPedidos()
  void adiantarAplicacoes()
})
</script>

<template>
  <div class="relative isolate size-full overflow-clip">
    <PapelDeParede :id="preferencias.papel" />
    <AreaDeTrabalho
      :inert="bloqueio.estado !== 'livre'"
      class="transition-[opacity,scale] delay-[calc(var(--duracao-bloqueio)*0.25)] duration-[calc(var(--duracao-bloqueio)*0.75)] ease-suave"
      :class="escondida"
    />
    <TelaDeBloqueio v-if="bloqueio.estado !== 'livre' || bloqueio.descida !== null" />
  </div>
</template>
