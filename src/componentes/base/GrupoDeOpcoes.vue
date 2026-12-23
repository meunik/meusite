<script setup lang="ts">
import { computed, onMounted, onUpdated, useTemplateRef } from 'vue'

const { colunas } = defineProps<{
  rotulo: string
  /** Máximo de colunas; em espaço estreito cai para duas e para uma. */
  colunas?: number
}>()
defineSlots<{ default?(): unknown }>()

const grupo = useTemplateRef<HTMLElement>('grupo')
const PASSOS = new Map([['ArrowRight', 1], ['ArrowDown', 1], ['ArrowLeft', -1], ['ArrowUp', -1]])

const grade = computed(() => {
  if (colunas === 1) return ''
  if (colunas === 2) return '@sm:grid-cols-2'
  if (colunas === 4) return '@xs:grid-cols-2 @2xl:grid-cols-4'
  return '@xs:grid-cols-2 @xl:grid-cols-3'
})

function opcoes(): HTMLElement[] {
  return [...(grupo.value?.querySelectorAll<HTMLElement>('[role="radio"]:not(:disabled)') ?? [])]
}

/** Como num grupo de rádio nativo: a seta anda e já escolhe. */
function aoTeclar(evento: KeyboardEvent) {
  const passo = PASSOS.get(evento.key)
  const lista = opcoes()
  const atual = lista.indexOf(evento.target as HTMLElement)
  if (!passo || atual < 0) return
  evento.preventDefault()
  const proxima = lista[(atual + passo + lista.length) % lista.length]
  proxima.focus()
  proxima.click()
}

/** Sem nada escolhido, a primeira opção precisa continuar alcançável pelo Tab. */
function garantirEntrada() {
  const lista = opcoes()
  if (lista.length && lista.every((opcao) => opcao.tabIndex < 0)) lista[0].tabIndex = 0
}
onMounted(garantirEntrada)
onUpdated(garantirEntrada)
</script>

<template>
  <div class="@container">
    <div ref="grupo" role="radiogroup" :aria-label="rotulo" class="grid grid-cols-1 gap-3" :class="grade" @keydown="aoTeclar">
      <slot />
    </div>
  </div>
</template>
