<script setup lang="ts">
import { ref } from 'vue'
import Cartao from '@/componentes/base/Cartao.vue'
import CartaoDeOpcao from '@/componentes/base/CartaoDeOpcao.vue'
import GrupoDeOpcoes from '@/componentes/base/GrupoDeOpcoes.vue'
import Secao from '@/componentes/base/Secao.vue'
import PapelDeParede from '@/componentes/sistema/PapelDeParede.vue'
import { papeis } from '@/sistema/papeis'
import { usePreferenciasStore } from '@/stores/preferencias'

const preferencias = usePreferenciasStore()
const cliques = ref(0)
const semPrevia = ref('')
</script>

<template>
  <Secao titulo="Cartao e CartaoDeOpcao" icone="lucide:layout-grid">
    <div class="flex flex-col gap-4">
      <Cartao>
        <template #cabecalho><h3>Cabeçalho</h3></template>
        Cartão comum, espaço médio.
        <template #rodape><span class="text-mini text-texto-secundario">Rodapé</span></template>
      </Cartao>
      <Cartao interativo espaco="grande" @click="cliques++">Interativo, espaço grande. Cliques: {{ cliques }}</Cartao>
      <GrupoDeOpcoes rotulo="Papel de parede">
        <CartaoDeOpcao
          v-for="papel in papeis"
          :key="papel.id"
          :titulo="papel.nome"
          :selecionado="preferencias.papel === papel.id"
          @escolher="preferencias.definirPapel(papel.id)"
        >
          <template #previa><PapelDeParede :id="papel.id" miniatura /></template>
        </CartaoDeOpcao>
      </GrupoDeOpcoes>
      <GrupoDeOpcoes rotulo="Sem prévia" :colunas="2">
        <CartaoDeOpcao titulo="Opção A" descricao="Com descrição" :selecionado="semPrevia === 'a'" @escolher="semPrevia = 'a'" />
        <CartaoDeOpcao titulo="Opção B" :selecionado="semPrevia === 'b'" @escolher="semPrevia = 'b'" />
      </GrupoDeOpcoes>
    </div>
  </Secao>
</template>
