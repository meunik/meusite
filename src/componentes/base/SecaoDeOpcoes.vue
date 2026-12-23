<script setup lang="ts" generic="Id extends string">
import CartaoDeOpcao from './CartaoDeOpcao.vue'
import GrupoDeOpcoes from './GrupoDeOpcoes.vue'
import Secao from './Secao.vue'
import type { Opcao } from '@/tipos/opcoes'

/** Uma escolha com prévia: tema, fundo, papel de parede, sistema ou modelo de impressão. */
defineProps<{
  titulo: string
  icone: string
  opcoes: Opcao<Id>[]
  atual: Id
  colunas?: number
  /** A opção em uso recebe o foco quando a janela abre. */
  focoInicial?: boolean
}>()
defineEmits<{ escolher: [id: Id] }>()
defineSlots<{ previa(props: { id: Id }): unknown }>()
</script>

<template>
  <Secao :titulo="titulo" :icone="icone">
    <GrupoDeOpcoes :rotulo="titulo" :colunas="colunas">
      <CartaoDeOpcao
        v-for="opcao in opcoes"
        :key="opcao.id"
        :titulo="opcao.titulo"
        :descricao="opcao.descricao"
        :selecionado="opcao.id === atual"
        :data-foco-inicial="(focoInicial && opcao.id === atual) || undefined"
        @escolher="$emit('escolher', opcao.id)"
      >
        <template #previa><slot name="previa" :id="opcao.id" /></template>
      </CartaoDeOpcao>
    </GrupoDeOpcoes>
  </Secao>
</template>
