<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import IconeDoAplicativo from '@/componentes/sistema/IconeDoAplicativo.vue'
import { acharApp } from '@/sistema/registro'
import { useAbertosStore } from '@/stores/abertos'
import { useJanelasStore } from '@/stores/janelas'
import type { DefinicaoDeCelular } from '@/tipos/sistema'
import { lugarDoCartao } from './cartoes'
import { useGestoDosCartoes } from './useGestoDosCartoes'

/**
 * A camada por cima dos cartões, que são as janelas de verdade: o nome de cada um e onde o dedo pega.
 * Tocar abre, puxar para cima fecha e tocar fora volta ao início.
 */
const { forma } = defineProps<{ forma: DefinicaoDeCelular['abertos'] }>()

const abertos = useAbertosStore()
const janelas = useJanelasStore()
const camada = useTemplateRef<HTMLElement>('camada')
const aoApertar = useGestoDosCartoes(() => forma)

const cartoes = computed(() => abertos.fila.flatMap((id, indice) => {
  const janela = janelas.achar(id)
  const app = janela && acharApp(janela.app)
  if (!janela || !app) return []
  const { x, y, escala, visivel } = lugarDoCartao(indice, abertos.cena, forma, janelas.area)
  const { largura, altura } = janelas.area
  return [{
    id, app, titulo: janela.titulo, visivel, noMeio: Math.round(abertos.cena.posicao) === indice,
    estilo: {
      width: `${largura * escala}px`, height: `${altura * escala}px`, zIndex: abertos.fila.length - indice,
      transform: `translate(${x + largura * (1 - escala) / 2}px, ${y + (abertos.erguido?.id === id ? abertos.erguido.dy : 0) + altura * (1 - escala) / 2}px)`
    }
  }]
}))

watch(() => abertos.aberta, async (aberta) => {
  if (!aberta) return
  await nextTick()
  camada.value?.focus({ preventScroll: true })
})
</script>

<template>
  <div
    v-if="abertos.aberta"
    ref="camada"
    role="dialog"
    tabindex="-1"
    aria-label="Aplicativos abertos"
    data-abertos
    class="absolute inset-0 z-(--z-barra) touch-none overflow-hidden select-none"
    @pointerdown="aoApertar"
    @keydown.esc="abertos.sair(janelas.ativa?.id ?? null)"
    @click.self="abertos.sair(null)"
  >
    <div
      v-for="cartao in cartoes"
      :key="cartao.id"
      :data-cartao-de="cartao.id"
      class="absolute top-0 left-0 transition-[transform] duration-(--duracao-media) ease-entrada"
      :class="{ 'duration-0!': abertos.naMao || abertos.erguido?.id === cartao.id, invisible: !cartao.visivel }"
      :style="cartao.estilo"
    >
      <p
        class="sobre-papel absolute inset-x-0 -top-11 flex items-center gap-2 truncate px-2 text-pequeno transition-opacity duration-(--duracao-media)"
        :class="{ 'justify-center': forma === 'lado-a-lado', 'opacity-0': forma === 'empilhados' && !cartao.noMeio }"
      >
        <span class="grid size-7 shrink-0 place-items-center overflow-hidden rounded-[9px] bg-(--fundo-icone)"><IconeDoAplicativo :app="cartao.app" :tamanho="16" /></span>
        <span class="truncate">{{ cartao.titulo }}</span>
      </p>
      <button type="button" class="size-full rounded-(--raio-cartao)" :aria-label="`Abrir ${cartao.titulo}`" @click="abertos.sair(cartao.id)" />
      <Botao class="so-leitores" @click="abertos.fechar(cartao.id)">Fechar {{ cartao.titulo }}</Botao>
    </div>
    <p v-if="!cartoes.length" class="sobre-papel pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center">Nenhum aplicativo aberto</p>
    <button
      v-else-if="forma === 'lado-a-lado'"
      type="button"
      data-fechar-tudo
      class="absolute bottom-[6%] left-1/2 h-11 -translate-x-1/2 rounded-pilula bg-(--fundo-widget) px-6 text-texto-titulo"
      @click="abertos.fecharTodos"
    >
      Fechar tudo
    </button>
  </div>
</template>
