<script setup lang="ts">
import Cartao from '@/componentes/base/Cartao.vue'
import Etiqueta from '@/componentes/base/Etiqueta.vue'
import Pares from '@/componentes/base/Pares.vue'
import Secao from '@/componentes/base/Secao.vue'
import TextoMarcado from '@/componentes/conteudo/TextoMarcado.vue'
import { DADOS } from '@/dados'
import { itensDa } from '../secoes'
import type { SecaoNaTela } from '../secoes'
import CartaoDoCurriculo from './CartaoDoCurriculo.vue'
import ProjetosDoCurriculo from './ProjetosDoCurriculo.vue'

const { secao } = defineProps<{ secao: SecaoNaTela }>()

const { informacoesPessoais, habilidades, idiomas } = DADOS.curriculo
const paresDeIdiomas = idiomas.map(({ idioma, nivel }): [string, string] => [idioma, nivel])
</script>

<template>
  <!-- tabindex -1: recebe o foco quando o chat ou um link pede esta seção. -->
  <Secao
    :titulo="secao.nome"
    :icone="secao.icone"
    tamanho="grande"
    :data-secao="secao.id"
    tabindex="-1"
    class="gap-3! rounded-medio"
  >
    <TextoMarcado
      v-if="secao.id === 'resumo'"
      :texto="informacoesPessoais.resumo"
      marca="p"
      class="max-w-[72ch] text-medio leading-relaxed [&_strong]:text-texto-titulo"
    />

    <Cartao v-else-if="secao.id === 'habilidades'" class="gap-4">
      <div v-for="{ categoria, itens } in habilidades" :key="categoria" class="flex flex-col gap-2">
        <h3 class="text-mini text-texto-secundario">{{ categoria }}</h3>
        <!-- O nome é o escrito nos dados. `ListaDeTecnologias` o deduz do ícone, que aqui é opcional. -->
        <ul class="flex flex-wrap gap-2" :aria-label="categoria">
          <li v-for="{ nome, icone } in itens" :key="nome" class="flex"><Etiqueta :icone="icone">{{ nome }}</Etiqueta></li>
        </ul>
      </div>
    </Cartao>

    <Cartao v-else-if="secao.id === 'idiomas'"><Pares :itens="paresDeIdiomas" /></Cartao>

    <ProjetosDoCurriculo v-else-if="secao.id === 'projetos'" />

    <ol v-else class="flex flex-col gap-3">
      <CartaoDoCurriculo v-for="(item, indice) in itensDa(secao.id)" :key="indice" :item="item" />
    </ol>
  </Secao>
</template>
