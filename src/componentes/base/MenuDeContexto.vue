<script lang="ts">
export interface OpcaoDoMenu<Id extends string = string> {
  id: Id
  titulo: string
  icone?: string
  /** Aparece apagada e não pode ser escolhida. */
  desativada?: boolean
  /** Um traço antes dela. */
  separa?: boolean
}
</script>

<script setup lang="ts" generic="Id extends string">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import ItemDeLista from './ItemDeLista.vue'
import { limitar } from '@/utilitarios/numero'

/** Menu curto preso a um elemento, inteiro dentro da tela. Existe enquanto está aberto: quem usa põe um `v-if`. */
const { ancora, lado, ponto = null, densidade = 'normal' } = defineProps<{
  nome: string
  opcoes: OpcaoDoMenu<Id>[]
  ancora: HTMLElement
  /** De que lado da âncora ele abre. */
  lado: 'cima' | 'direita'
  /** Onde o ponteiro clicou. Com ele, o menu abre ali. */
  ponto?: { x: number; y: number } | null
  densidade?: 'compacta' | 'normal'
}>()
const emit = defineEmits<{ escolher: [id: Id]; fechar: [] }>()

const FOLGA = 8
const DISTANCIA = 12
const caixa = useTemplateRef<HTMLElement>('caixa')
const lugar = ref({ left: '0px', top: '0px' })

function posicionar() {
  if (!caixa.value) return
  const { offsetWidth: largura, offsetHeight: altura } = caixa.value
  const alvo = ancora.getBoundingClientRect()
  const x = ponto ? ponto.x : lado === 'direita' ? alvo.right + DISTANCIA : alvo.left + (alvo.width - largura) / 2
  const y = ponto ? ponto.y : lado === 'direita' ? alvo.top : alvo.top - altura - DISTANCIA
  lugar.value = {
    left: `${limitar(x, FOLGA, window.innerWidth - largura - FOLGA)}px`,
    top: `${limitar(y, FOLGA, window.innerHeight - altura - FOLGA)}px`
  }
}

const itens = () => [...caixa.value?.querySelectorAll<HTMLElement>('[role="menuitem"]:enabled') ?? []]

/** O foco volta à âncora antes do aviso: a ação escolhida ainda pode levá-lo a outro lugar. */
function sair(escolhido?: Id) {
  ancora.focus({ preventScroll: true })
  emit('fechar')
  if (escolhido) emit('escolher', escolhido)
}

function aoTeclar(evento: KeyboardEvent) {
  const todos = itens()
  const atual = todos.indexOf(evento.target as HTMLElement)
  const destino = { ArrowDown: atual + 1, ArrowUp: atual - 1, Home: 0, End: -1 }[evento.key]
  if (evento.key === 'Tab') return sair() // o foco volta à âncora e o Tab segue dali
  if (evento.key === 'Escape') sair()
  else if (destino !== undefined) todos.at(destino % todos.length)?.focus()
  else return
  evento.preventDefault()
  evento.stopPropagation()
}

function aoApertar({ target }: PointerEvent) {
  if (!(target instanceof Node) || !caixa.value?.contains(target)) emit('fechar')
}
/** Também é o que acontece quando se clica dentro de um iframe, que engole o clique. */
const aoPerderAPagina = () => emit('fechar')

onMounted(() => {
  posicionar()
  itens()[0]?.focus({ preventScroll: true })
  window.addEventListener('pointerdown', aoApertar, true)
  window.addEventListener('blur', aoPerderAPagina)
  window.addEventListener('resize', aoPerderAPagina)
})
onBeforeUnmount(() => {
  window.removeEventListener('pointerdown', aoApertar, true)
  window.removeEventListener('blur', aoPerderAPagina)
  window.removeEventListener('resize', aoPerderAPagina)
})
</script>

<template>
  <Teleport to="body">
    <div
      ref="caixa"
      role="menu"
      :aria-label="nome"
      class="fixed z-(--z-menu) flex w-max min-w-44 flex-col rounded-grande bg-menu p-1.5 shadow-flutuante vidro select-none"
      :style="lugar"
      @keydown="aoTeclar"
      @contextmenu.prevent
    >
      <template v-for="opcao in opcoes" :key="opcao.id">
        <div v-if="opcao.separa" role="separator" class="mx-1 my-1 h-px bg-hover" />
        <ItemDeLista
          role="menuitem"
          tabindex="-1"
          :data-opcao="opcao.id"
          :icone="opcao.icone"
          :titulo="opcao.titulo"
          :densidade="densidade"
          :disabled="opcao.desativada"
          class="text-pequeno disabled:pointer-events-none disabled:opacity-55"
          @click="sair(opcao.id)"
        />
      </template>
    </div>
  </Teleport>
</template>
