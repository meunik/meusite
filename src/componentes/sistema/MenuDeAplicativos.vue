<script setup lang="ts">
import { computed, nextTick, onScopeDispose, useTemplateRef, watch } from 'vue'
import ItemDeLista from '@/componentes/base/ItemDeLista.vue'
import { aplicacoes } from '@/sistema/registro'
import { useJanelasStore } from '@/stores/janelas'
import AtalhoDeAplicativo from './AtalhoDeAplicativo.vue'
import IconeDoAplicativo from './IconeDoAplicativo.vue'
import RodapeDoMenu from './RodapeDoMenu.vue'
import { navegarNaGrade } from './navegarNaGrade'
import { BOTAO_DE_MENU, useMenu } from './useMenu'
import { useMoldura } from './useMoldura'

const janelas = useJanelasStore()
const pele = useMoldura()
const { aberto, fecharMenu } = useMenu()
const caixa = useTemplateRef<HTMLElement>('caixa')
const apps = aplicacoes.filter((app) => app.noMenu !== false)

const FORMATOS = {
  painel: { caixa: 'bottom-3 left-1/2 w-120 -translate-x-1/2 rounded-grande bg-menu vidro p-4 shadow-janela', grade: 'grid-cols-2 gap-1', entrada: 'translate-y-8 opacity-0' },
  grade: { caixa: 'bottom-2 left-1/2 w-130 -translate-x-1/2 rounded-barra bg-menu vidro p-5 shadow-janela', grade: 'grid-cols-5 gap-2', entrada: 'scale-90 opacity-0' },
  'tela-cheia': { caixa: 'inset-0 px-5 py-7 md:py-15', grade: 'mx-auto w-full max-w-4xl grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-x-4 gap-y-6 md:grid-cols-[repeat(auto-fill,minmax(128px,1fr))] md:gap-y-8', entrada: 'scale-105 opacity-0' }
}
const formato = computed(() => FORMATOS[pele.value.menu])

function escolher(id: string) {
  fecharMenu()
  janelas.abrir(id)
}

/** Em tela cheia o fundo é a própria caixa. No clique, e não no apertar: arrastar o dedo ali é rolar. */
function aoClicarNaCaixa({ target }: MouseEvent) {
  if (pele.value.menu === 'tela-cheia' && target instanceof Element && !target.closest('[role="menuitem"]')) fecharMenu()
}

function aoTeclar(evento: KeyboardEvent) {
  if (evento.key === 'Tab') return fecharMenu() // o foco volta ao botão e o Tab segue dali
  if (evento.key === 'Escape') fecharMenu()
  else {
    const itens = [...caixa.value?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []]
    const topo = itens[0]?.getBoundingClientRect().top
    const colunas = itens.filter((item) => item.getBoundingClientRect().top === topo).length
    const destino = navegarNaGrade(evento.key, itens.indexOf(evento.target as HTMLElement), itens.length, colunas)
    if (destino === null) return
    itens[destino].focus()
  }
  evento.preventDefault()
  evento.stopPropagation()
}

function aoApertar({ target }: PointerEvent) {
  if (!(target instanceof Element) || caixa.value?.contains(target) || target.closest(`[${BOTAO_DE_MENU}]`)) return
  fecharMenu()
}

const pararDeOuvir = () => window.removeEventListener('pointerdown', aoApertar, true)
watch(aberto, async (estaAberto) => {
  pararDeOuvir()
  if (!estaAberto) return
  window.addEventListener('pointerdown', aoApertar, true)
  await nextTick()
  caixa.value?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
})
onScopeDispose(pararDeOuvir)
</script>

<template>
  <!-- O véu também cobre os iframes, que engoliriam o clique fora. -->
  <Transition enter-active-class="transition-opacity duration-(--duracao-media)" leave-active-class="transition-opacity duration-(--duracao-rapida)" enter-from-class="opacity-0" leave-to-class="opacity-0">
    <div v-if="aberto" class="absolute inset-0 z-(--z-menu)" :class="{ 'bg-papel-1/85 backdrop-blur-xl': pele.menu === 'tela-cheia' }" @mousedown.prevent />
  </Transition>
  <Transition
    enter-active-class="transition duration-(--duracao-media) ease-entrada"
    leave-active-class="transition duration-(--duracao-rapida) ease-saida"
    :enter-from-class="formato.entrada"
    :leave-to-class="formato.entrada"
  >
    <div v-if="aberto" ref="caixa" class="absolute z-(--z-menu) flex max-h-full max-w-full flex-col" :class="formato.caixa" @click="aoClicarNaCaixa" @keydown="aoTeclar">
      <div role="menu" aria-label="Aplicativos" class="rolagem grid min-h-0 content-start p-1" :class="formato.grade">
        <template v-for="app in apps" :key="app.id">
          <ItemDeLista v-if="pele.menu === 'painel'" role="menuitem" :titulo="app.titulo" @click="escolher(app.id)">
            <template #antes><IconeDoAplicativo :app="app" /></template>
          </ItemDeLista>
          <AtalhoDeAplicativo v-else role="menuitem" :app="app" :lugar="pele.menu === 'grade' ? 'menu' : 'tela-cheia'" @click="escolher(app.id)" />
        </template>
      </div>
      <RodapeDoMenu v-if="pele.menu === 'painel'" />
    </div>
  </Transition>
</template>
