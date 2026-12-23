<script setup lang="ts">
defineProps<{
  itens: [rotulo: string, valor: string][]
  /** Em lugar estreito (`@container` do pai), o valor passa para baixo do rótulo. */
  empilhavel?: boolean
}>()
defineSlots<{ rotulo?(props: { rotulo: string }): unknown; valor?(props: { valor: string }): unknown }>()
</script>

<template>
  <dl
    class="grid"
    :class="empilhavel
      ? 'gap-x-[2ch] @min-[520px]:grid-cols-[minmax(14ch,22ch)_minmax(0,1fr)] [&>dd]:pb-0.75 @min-[520px]:[&>dd]:pt-0.75 [&>dt]:pt-0.75 @min-[520px]:[&>dt]:pb-0.75'
      : 'grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-4 gap-y-1'"
  >
    <template v-for="([rotulo, valor], indice) in itens" :key="indice">
      <dt class="text-texto-secundario">
        <slot name="rotulo" :rotulo="rotulo">{{ rotulo }}</slot>
      </dt>
      <dd class="wrap-anywhere text-texto-principal">
        <slot name="valor" :valor="valor">{{ valor }}</slot>
      </dd>
    </template>
  </dl>
</template>
