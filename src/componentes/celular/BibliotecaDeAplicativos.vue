<script setup lang="ts">
import Icone from '@/componentes/base/Icone.vue'
import { useMenu } from '@/componentes/sistema/useMenu'
import { agrupar } from './grupos'
import IconeNaTela from './IconeNaTela.vue'
import { itensDaTela } from './naTela'

/** A última tela: todos os aplicativos em grupos. Grupo com mais de quatro junta os que sobram no último quarto. */
const { abrirMenu } = useMenu()
const grupos = agrupar(itensDaTela).map(({ nome, itens }) => ({
  nome,
  grandes: itens.length > 4 ? itens.slice(0, 3) : itens,
  pequenos: itens.length > 4 ? itens.slice(3) : []
}))
</script>

<template>
  <section aria-label="Biblioteca de Apps" data-rola class="rolagem overflow-x-hidden overscroll-x-auto touch-pan-x touch-pan-y pt-4 pb-10! [scrollbar-width:none]">
    <button
      type="button"
      class="mx-auto flex h-11 w-full max-w-110 items-center justify-center gap-2 rounded-pilula bg-(--fundo-widget) text-medio text-texto-principal"
      @click="abrirMenu($event.currentTarget, true)"
    >
      <Icone nome="lucide:search" :tamanho="17" /> Biblioteca de Apps
    </button>
    <div class="mx-auto mt-5 grid max-w-110 grid-cols-2 gap-x-4 gap-y-4">
      <div v-for="grupo in grupos" :key="grupo.nome">
        <div class="grid aspect-square grid-cols-2 place-items-center rounded-barra bg-(--fundo-widget) p-2.5 shadow-leve">
          <IconeNaTela v-for="item in grupo.grandes" :key="item.id" :item="item" sem-nome :data-aplicativo="item.id" />
          <div v-if="grupo.pequenos.length" class="grid size-15 grid-cols-2 place-items-center">
            <IconeNaTela v-for="item in grupo.pequenos" :key="item.id" :item="item" sem-nome class="[zoom:.42]" :data-aplicativo="item.id" />
          </div>
        </div>
        <h2 class="sobre-papel mt-1.5 text-center text-mini font-normal">{{ grupo.nome }}</h2>
      </div>
    </div>
  </section>
</template>
