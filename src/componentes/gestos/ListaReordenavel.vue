<script setup lang="ts" generic="T">
import { useTemplateRef } from 'vue'
import { useReordenar } from '@/composables/useReordenar'

/**
 * Lista que se reordena segurando e arrastando, ou com Shift + setas no item em foco.
 * O arranjo (vão, colunas, rolagem) vem na `class` de quem usa; a ordem nova chega em `reordenar`, só ao soltar.
 */
const props = defineProps<{
  itens: T[]
  chave: (item: T) => string
  rotulo: (item: T) => string
  orientacao: 'horizontal' | 'vertical' | 'grade'
  /** Nome acessível da lista. */
  nome: string
  marca?: string
  desativada?: boolean
}>()
const emit = defineEmits<{ reordenar: [chaves: string[]] }>()
defineSlots<{ item(props: { item: T; arrastando: boolean }): unknown }>()

const { arrastando, atributos, estilo, anuncio } = useReordenar({
  chaves: () => props.itens.map(props.chave),
  orientacao: () => props.orientacao,
  recipiente: useTemplateRef<HTMLElement>('recipiente'),
  rotulo: (chave) => {
    const item = props.itens.find((candidato) => props.chave(candidato) === chave)
    return item === undefined ? chave : props.rotulo(item)
  },
  aoReordenar: (chaves) => emit('reordenar', chaves),
  desativada: () => props.desativada
})

const arranjos = { horizontal: 'flex', vertical: 'flex flex-col', grade: '' }
</script>

<template>
  <component :is="marca ?? 'div'" ref="recipiente" role="list" :aria-label="nome" :class="arranjos[orientacao]">
    <component
      :is="marca === 'ul' || marca === 'ol' ? 'li' : 'div'"
      v-for="item in itens"
      :key="chave(item)"
      :role="$attrs.role ? 'presentation' : 'listitem'"
      class="touch-manipulation select-none"
      :class="[orientacao !== 'grade' && 'shrink-0', arrastando === chave(item) && 'cursor-grabbing [&_*]:cursor-grabbing']"
      :style="estilo(chave(item))"
      v-bind="atributos(chave(item))"
    >
      <slot name="item" :item="item" :arrastando="arrastando === chave(item)" />
    </component>
    <!-- Fora da lista no DOM: dentro dela só cabem itens. -->
    <Teleport to="body"><span class="so-leitores" aria-live="polite">{{ anuncio }}</span></Teleport>
  </component>
</template>
