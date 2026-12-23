<script setup lang="ts">
import { computed } from 'vue'
import ListaReordenavel from '@/componentes/gestos/ListaReordenavel.vue'
import { usePele } from '@/composables/usePele'
import { aplicacoes } from '@/sistema/registro'
import { useJanelasStore } from '@/stores/janelas'
import { usePreferenciasStore } from '@/stores/preferencias'
import AtalhoDeAplicativo from './AtalhoDeAplicativo.vue'
import { emOrdem } from './listas'

const janelas = useJanelasStore()
const preferencias = usePreferenciasStore()
const pele = usePele()

const naArea = aplicacoes.filter((app) => app.naArea !== false)
const itens = computed(() => emOrdem(preferencias.ordemDosIcones, naArea))
</script>

<template>
  <!--
    Colunas de cima para baixo; no celular, linhas. À direita, a grade corre ao contrário.
    A altura da linha comporta o nome em duas linhas e ainda sobra respiro até o ícone de baixo.
    A lista tem só o tamanho dos ícones (auto-fit): é isso que faz soltar longe dela devolver o ícone ao lugar.
  -->
  <div class="absolute inset-0 z-(--z-icones) p-2 max-md:rolagem">
    <ListaReordenavel
      :itens="itens"
      :chave="(app) => app.id"
      :rotulo="(app) => app.titulo"
      nome="Aplicativos na área de trabalho"
      orientacao="grade"
      class="grid gap-x-1 max-md:auto-rows-[96px] max-md:grid-cols-[repeat(auto-fill,minmax(84px,1fr))] md:max-h-full md:w-max md:auto-cols-[92px] md:grid-flow-col md:grid-rows-[repeat(auto-fit,96px)] md:[@media(height<890px)]:grid-rows-[repeat(auto-fit,88px)] [&>*]:[direction:ltr]"
      :class="{ 'md:ml-auto md:[direction:rtl]': pele.icones === 'direita' }"
      @reordenar="preferencias.definirOrdemDosIcones"
    >
      <template #item="{ item, arrastando }">
        <AtalhoDeAplicativo :app="item" :class="{ 'bg-secundario! shadow-flutuante': arrastando }" @click="janelas.abrir(item.id)">
          <span class="sobre-papel">{{ item.titulo }}</span>
        </AtalhoDeAplicativo>
      </template>
    </ListaReordenavel>
  </div>
</template>
