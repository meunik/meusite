<script setup lang="ts">
import { computed } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import Icone from '@/componentes/base/Icone.vue'
import { useMenuStore } from '../stores/menu'
import type { ItemDaArvore } from '../tipos'
import Dialogo from './Dialogo.vue'
import { destinosDoLink } from './opcoes'

const { item } = defineProps<{ item: ItemDaArvore }>()

const menu = useMenuStore()
const link = computed(() => menu.linkDe(item))
const destinos = computed(() => destinosDoLink(item.nome, link.value))
const PECA = 'flex min-h-20 flex-col items-center justify-center gap-2 rounded-medio bg-campo p-3 text-pequeno text-texto-principal no-underline hover:bg-hover hover:text-texto-titulo'
</script>

<template>
  <Dialogo :titulo="`Compartilhar ${item.nome}`">
    <p class="rounded-medio bg-campo px-3 py-2 font-codigo text-mini text-texto-principal wrap-anywhere select-text">{{ link }}</p>
    <ul class="grid grid-cols-2 gap-2 @lg:grid-cols-4">
      <li v-for="({ id, titulo, icone, endereco }, indice) in destinos" :key="id">
        <!-- O e-mail abre no programa da pessoa: em outra aba, sobraria uma em branco. -->
        <a
          :href="endereco"
          :target="id === 'mail' ? undefined : '_blank'"
          rel="noopener noreferrer"
          :data-foco="indice === 0 || undefined"
          :data-destino="id"
          :class="PECA"
          @click="menu.dialogo = null"
        >
          <Icone :nome="icone" :tamanho="24" />{{ titulo }}
        </a>
      </li>
      <li>
        <button type="button" data-destino="link" class="w-full" :class="PECA" @click="menu.copiarTexto(link, 'Link copiado.'); menu.dialogo = null">
          <Icone nome="lucide:link" :tamanho="24" />Copiar link
        </button>
      </li>
    </ul>
    <template #botoes><Botao @click="menu.dialogo = null">Fechar</Botao></template>
  </Dialogo>
</template>
