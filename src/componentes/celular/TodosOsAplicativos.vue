<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import Campo from '@/componentes/base/Campo.vue'
import ItemDeLista from '@/componentes/base/ItemDeLista.vue'
import AtalhoDeAplicativo from '@/componentes/sistema/AtalhoDeAplicativo.vue'
import IconeDoAplicativo from '@/componentes/sistema/IconeDoAplicativo.vue'
import { useMenu } from '@/componentes/sistema/useMenu'
import { aplicacoes } from '@/sistema/registro'
import { useJanelasStore } from '@/stores/janelas'
import { simples } from '@/utilitarios/simples'
import { useDeslizar } from './useDeslizar'

/** Todos em ordem alfabética, com busca: gaveta que sobe ou biblioteca que vem da direita. */
const { forma } = defineProps<{ forma: 'gaveta' | 'biblioteca' }>()

const FORMAS = {
  gaveta: { caixa: 'top-6 rounded-t-barra shadow-janela', entrada: 'translate-y-full', topo: 'touch-none' },
  biblioteca: { caixa: 'top-0', entrada: 'translate-x-full', topo: '' }
}
const todos = aplicacoes.filter((app) => app.noMenu !== false).sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'))

const janelas = useJanelasStore()
const { aberto, buscando, fecharMenu } = useMenu()
const caixa = useTemplateRef<HTMLElement>('caixa')
const campo = useTemplateRef<InstanceType<typeof Campo>>('campo')
const busca = ref('')
const achados = computed(() => todos.filter((app) => simples(app.titulo).includes(simples(busca.value))))

const aoDeslizarNoTopo = useDeslizar({ baixo: () => { if (forma === 'gaveta') fecharMenu() } })
const aoDeslizar = useDeslizar({ direita: () => { if (forma === 'biblioteca') fecharMenu() } })

function escolher(id: string) {
  fecharMenu(false)
  janelas.abrir(id)
}

/** Aberta com um deslizar, o cursor não vai para a busca: o teclado cobriria metade da lista. */
watch(aberto, async (estaAberto) => {
  if (!estaAberto) return
  busca.value = ''
  await nextTick()
  if (buscando.value) campo.value?.focar()
  else caixa.value?.focus({ preventScroll: true })
})
</script>

<template>
  <Transition
    enter-active-class="transition duration-(--duracao-abrir) ease-entrada"
    leave-active-class="transition duration-(--duracao-media) ease-saida"
    :enter-from-class="FORMAS[forma].entrada"
    :leave-to-class="FORMAS[forma].entrada"
  >
    <div
      v-if="aberto"
      ref="caixa"
      role="dialog"
      tabindex="-1"
      aria-label="Aplicativos"
      class="absolute inset-x-0 bottom-0 z-(--z-menu) flex touch-pan-y flex-col bg-menu vidro"
      :class="FORMAS[forma].caixa"
      @keydown.esc="fecharMenu()"
      @pointerdown="aoDeslizar"
    >
      <div class="shrink-0 px-4 pt-3 pb-2" :class="FORMAS[forma].topo" @pointerdown="aoDeslizarNoTopo">
        <span v-if="forma === 'gaveta'" class="mx-auto mb-3 block h-1 w-9 rounded-pilula bg-icone-normal" aria-hidden="true" />
        <Campo
          ref="campo"
          v-model="busca"
          class="[&>div]:min-h-12 [&>div]:rounded-pilula [&>div]:px-4 [&>div]:text-medio"
          tipo="search"
          rotulo="Buscar aplicativos"
          dica="Buscar aplicativos"
          icone="lucide:search"
          @enviar="achados.length && escolher(achados[0].id)"
        />
      </div>
      <div
        class="rolagem min-h-0 flex-1 content-start px-4 pt-2 pb-8"
        :class="forma === 'gaveta' && 'grid auto-rows-min grid-cols-[repeat(auto-fill,minmax(80px,1fr))] gap-y-3'"
      >
        <template v-for="app in achados" :key="app.id">
          <AtalhoDeAplicativo v-if="forma === 'gaveta'" :app="app" lugar="celular" :data-aplicativo="app.id" @click="escolher(app.id)" />
          <ItemDeLista v-else :titulo="app.titulo" class="min-h-14" :data-aplicativo="app.id" @click="escolher(app.id)">
            <template #antes><IconeDoAplicativo :app="app" :tamanho="32" /></template>
          </ItemDeLista>
        </template>
        <p v-if="!achados.length" role="status" class="col-span-full py-6 text-center text-texto-secundario">Nenhum aplicativo com esse nome.</p>
      </div>
    </div>
  </Transition>
</template>
