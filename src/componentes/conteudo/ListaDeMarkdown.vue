<script setup lang="ts">
import Icone from '@/componentes/base/Icone.vue'
import BlocosDeMarkdown from './BlocosDeMarkdown.vue'
import type { Lista } from '@/utilitarios/markdown/tipos'

/** Interno: lista com marcador, numerada ou de tarefas, com outros blocos dentro. */
defineProps<{ lista: Lista }>()
defineSlots<{ codigo(props: { codigo: string; linguagem: string }): unknown }>()
</script>

<template>
  <component
    :is="lista.ordenada ? 'ol' : 'ul'"
    :start="lista.ordenada && lista.inicio !== 1 ? lista.inicio : undefined"
    class="flex flex-col gap-1 pl-6 marker:text-destaque"
    :class="lista.ordenada ? 'list-decimal' : 'list-disc'"
  >
    <li v-for="(item, indice) in lista.itens" :key="indice" :class="{ 'relative list-none': item.feito !== null }">
      <Icone
        v-if="item.feito !== null"
        :nome="item.feito ? 'lucide:square-check-big' : 'lucide:square'"
        :rotulo="item.feito ? 'Feito' : 'Por fazer'"
        class="absolute top-1 -left-6"
        :class="item.feito ? 'text-destaque' : 'text-icone-normal'"
      />
      <div class="flex flex-col gap-1">
        <BlocosDeMarkdown :blocos="item.filhos">
          <template #codigo="dentro"><slot name="codigo" v-bind="dentro" /></template>
        </BlocosDeMarkdown>
      </div>
    </li>
  </component>
</template>
