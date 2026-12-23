<script setup lang="ts">
import Aviso from '@/componentes/base/Aviso.vue'
import Botao from '@/componentes/base/Botao.vue'
import { usePele } from '@/composables/usePele'
import { useAvisosStore } from '@/stores/avisos'

/** No máximo quatro (a store corta). É lida em voz alta sem roubar o foco. */
const avisos = useAvisosStore()
const pele = usePele()

const LUGARES = {
  'embaixo-direita': 'right-3 bottom-3',
  'topo-direita': 'right-3 top-3',
  'topo-centro': 'left-1/2 top-3 -translate-x-1/2'
}
</script>

<template>
  <div
    class="pointer-events-none absolute z-(--z-avisos) w-[min(360px,calc(100%-24px))]"
    :class="LUGARES[pele.avisos]"
    role="status"
    aria-live="polite"
    aria-label="Avisos"
  >
    <TransitionGroup
      tag="div"
      class="flex flex-col gap-2"
      enter-active-class="transition duration-(--duracao-media) ease-entrada"
      leave-active-class="transition duration-(--duracao-rapida) ease-saida"
      enter-from-class="translate-y-2 opacity-0"
      leave-to-class="opacity-0"
    >
      <Aviso v-for="aviso in avisos.avisos" :key="aviso.id" :tipo="aviso.tipo" :texto="aviso.texto" class="pointer-events-auto bg-menu! vidro text-pequeno shadow-flutuante">
        <Botao icone="lucide:x" rotulo="Dispensar aviso" variante="fantasma" tamanho="pequeno" @click="avisos.dispensar(aviso.id)" />
      </Aviso>
    </TransitionGroup>
  </div>
</template>
