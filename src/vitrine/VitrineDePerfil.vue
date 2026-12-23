<script setup lang="ts">
import Icone from '@/componentes/base/Icone.vue'
import Secao from '@/componentes/base/Secao.vue'
import FotoDoMarcos from '@/componentes/perfil/FotoDoMarcos.vue'
import ListaDeRedes from '@/componentes/perfil/ListaDeRedes.vue'
import ListaDeTecnologias from '@/componentes/perfil/ListaDeTecnologias.vue'
import { DADOS } from '@/dados'

const habilidades = DADOS.curriculo.habilidades.flatMap((categoria) => categoria.itens).flatMap((item) => item.icone ?? [])
const doSetup = [
  'mdi:cpu-64-bit', 'mdi:memory', 'mdi:expansion-card', 'mdi:monitor', 'mdi:mouse', 'mdi:keyboard', 'mdi:office-chair', 'mdi:headphones'
]
const proprios = [
  'app:marca', 'app:marcos-code', 'app:vscode', 'app:curriculo', 'app:impressao', 'app:setup',
  'app:fotos', 'app:aplicacoes', 'app:aplicacao', 'app:configuracoes', 'nome-que-nao-existe'
]
</script>

<template>
  <Secao titulo="Perfil e Icone" icone="lucide:user">
    <div class="flex flex-col gap-4">
      <div class="flex items-center gap-4">
        <FotoDoMarcos />
        <FotoDoMarcos :tamanho="48" />
        <Icone nome="app:marca" :tamanho="64" rotulo="Marca" class="text-texto-titulo" />
      </div>
      <ListaDeRedes com-cidade />
      <ListaDeRedes so-icones />
      <ListaDeTecnologias :icones="habilidades" />
      <ListaDeTecnologias :icones="habilidades" so-icones :tamanho="28" />
      <div class="flex flex-wrap gap-3 text-icone-normal">
        <Icone v-for="nome in proprios" :key="nome" :nome="nome" :tamanho="28" />
      </div>
      <div class="flex flex-wrap gap-3 text-icone-normal">
        <Icone v-for="nome in doSetup" :key="nome" :nome="nome" :tamanho="28" />
      </div>
    </div>
  </Secao>
</template>
