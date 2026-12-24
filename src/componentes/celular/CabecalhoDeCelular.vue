<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue'
import Icone from '@/componentes/base/Icone.vue'
import { acharApp } from '@/sistema/registro'
import { useJanelasStore } from '@/stores/janelas'
import type { DefinicaoDeCelular, Janela } from '@/tipos/sistema'
import { useTituloRecolhido } from './useTituloRecolhido'

/** O alto do aplicativo: voltar e o nome dele, ou o da página de dentro. Voltar na primeira página fecha. */
const { janela, forma } = defineProps<{ janela: Janela; forma: DefinicaoDeCelular['cabecalho'] }>()

const ALTURA_DO_TITULO = 52
const store = useJanelasStore()
const { recolhido, mostrar } = useTituloRecolhido(useTemplateRef<HTMLElement>('cabecalho'), ALTURA_DO_TITULO)

const grande = computed(() => forma === 'titulo-grande')
/** O grande e o pequeno se revezam; deitado (pouca altura) fica só o pequeno. */
const soPequeno = computed(() => recolhido.value || acharApp(janela.app)?.tituloPequeno)
const titulo = computed(() => store.internas.get(janela.id)?.titulo ?? janela.titulo)
watch(titulo, mostrar)
</script>

<template>
  <header ref="cabecalho" data-cabecalho class="relative shrink-0 text-texto-titulo select-none">
    <div class="flex items-center" :class="grande ? 'h-11' : 'h-14 gap-1 px-1'">
      <button
        type="button"
        data-acao="voltar"
        aria-label="Voltar"
        class="flex h-11 shrink-0 items-center rounded-pilula"
        :class="grande ? 'pr-3 pl-2 text-medio text-texto-destaque' : 'w-12 justify-center'"
        @click="store.voltar(janela.id)"
      >
        <Icone :nome="grande ? 'lucide:chevron-left' : 'lucide:arrow-left'" :tamanho="grande ? 26 : 22" />
        <template v-if="grande">Voltar</template>
      </button>
      <h2
        :id="`titulo-${janela.id}`"
        class="truncate"
        :class="grande ? ['absolute inset-x-24 text-center text-medio transition-opacity duration-(--duracao-media)', { 'opacity-0 [@media(height<500px)]:opacity-100': !soPequeno }] : 'text-grande font-normal'"
      >
        {{ titulo }}
      </h2>
    </div>
    <div
      v-if="grande"
      aria-hidden="true"
      class="overflow-hidden px-4 transition-[height,opacity] duration-(--duracao-media) ease-suave [@media(height<500px)]:h-0!"
      :class="{ 'opacity-0': soPequeno }"
      :style="{ height: soPequeno ? '0px' : `${ALTURA_DO_TITULO}px` }"
    >
      <p class="truncate text-[2rem]/[1.3] font-bold">{{ titulo }}</p>
    </div>
  </header>
</template>
