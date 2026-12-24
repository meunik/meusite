<script setup lang="ts">
import Cartao from '@/componentes/base/Cartao.vue'
import EstadoVazio from '@/componentes/base/EstadoVazio.vue'
import Icone from '@/componentes/base/Icone.vue'
import IconeDoAplicativo from '@/componentes/sistema/IconeDoAplicativo.vue'
import { useJanelasStore } from '@/stores/janelas'
import { publicadas } from './publicadas'

/** A lista das aplicações públicas; cada uma abre na janela dela. */
const janelas = useJanelasStore()
</script>

<template>
  <EstadoVazio v-if="!publicadas.length" icone="app:aplicacoes" titulo="Nenhuma aplicação nos dados." />
  <div v-else class="rolagem min-h-0 flex-1 p-4 @xl:p-6">
    <ul class="mx-auto flex max-w-270 flex-col gap-3">
      <li v-for="({ app, endereco }, indice) in publicadas" :key="app.id">
        <Cartao
          marca="button"
          type="button"
          interativo
          class="w-full"
          :data-foco-inicial="indice === 0 || undefined"
          @click="janelas.abrir(app.id)"
        >
          <span class="flex items-center gap-4">
            <IconeDoAplicativo :app="app" :tamanho="52" />
            <span class="min-w-0 flex-1">
              <span class="block text-medio font-semibold text-texto-titulo">{{ app.titulo }}</span>
              <span class="block text-pequeno wrap-anywhere">{{ endereco }}</span>
            </span>
            <Icone nome="lucide:chevron-right" :tamanho="18" class="text-icone-normal" />
          </span>
        </Cartao>
      </li>
    </ul>
  </div>
</template>
