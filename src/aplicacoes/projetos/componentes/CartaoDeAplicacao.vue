<script setup lang="ts">
import Cartao from '@/componentes/base/Cartao.vue'
import Icone from '@/componentes/base/Icone.vue'
import IconeDoAplicativo from '@/componentes/sistema/IconeDoAplicativo.vue'
import { useJanelasStore } from '@/stores/janelas'
import type { Publicada } from '../publicadas'

/** O cartão inteiro abre a aplicação na janela dela. */
defineProps<Publicada>()
const janelas = useJanelasStore()
</script>

<template>
  <li>
    <Cartao marca="button" type="button" interativo class="size-full justify-center" @click="janelas.abrir(app.id)">
      <span class="flex items-center gap-4">
        <span class="grid size-11 shrink-0 place-items-center rounded-medio bg-campo"><IconeDoAplicativo :app="app" :tamanho="28" /></span>
        <span class="min-w-0 flex-1">
          <span class="block text-medio font-semibold text-texto-titulo">{{ app.titulo }}</span>
          <span class="block text-pequeno wrap-anywhere">{{ endereco.replace('https://', '') }}</span>
        </span>
        <Icone nome="lucide:chevron-right" :tamanho="18" class="text-icone-normal" />
      </span>
    </Cartao>
  </li>
</template>
