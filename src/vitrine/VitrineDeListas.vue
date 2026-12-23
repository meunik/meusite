<script setup lang="ts">
import { ref } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import Campo from '@/componentes/base/Campo.vue'
import ItemDeLista from '@/componentes/base/ItemDeLista.vue'
import Pares from '@/componentes/base/Pares.vue'
import Secao from '@/componentes/base/Secao.vue'
import { iconeDaPasta, iconeDoArquivo } from '@/icones/arquivos'

const arquivos = ['README.md', 'App.vue', 'main.ts', 'package.json', 'sem-extensao']
const escolhido = ref('App.vue')
const pares: [string, string][] = [['Rótulo', 'Valor'], ['Outro', 'Um valor comprido que precisa quebrar em mais de uma linha']]
</script>

<template>
  <Secao titulo="ItemDeLista, Pares e Secao" icone="lucide:list">
    <div class="flex flex-col gap-4">
      <Secao titulo="Seção recolhível" :nivel="3" recolhivel>
        <template #acoes><Botao tamanho="pequeno" variante="fantasma" icone="lucide:file-plus" rotulo="Novo arquivo" /></template>
        <ItemDeLista :icone="iconeDaPasta('src', true)" titulo="src" densidade="compacta" />
        <ItemDeLista
          v-for="arquivo in arquivos"
          :key="arquivo"
          :icone="iconeDoArquivo(arquivo)"
          :titulo="arquivo"
          :recuo="1"
          :ativo="arquivo === escolhido"
          densidade="compacta"
          @click="escolhido = arquivo"
        >
          <template #depois><Botao tamanho="pequeno" variante="fantasma" icone="lucide:x" :rotulo="`Fechar ${arquivo}`" /></template>
        </ItemDeLista>
      </Secao>
      <div>
        <ItemDeLista icone="app:curriculo" titulo="Densidade normal" detalhe="Com detalhe embaixo" />
        <ItemDeLista icone="app:setup" titulo="Ativo" ativo />
      </div>
      <Pares :itens="pares" />
      <Pares :itens="pares">
        <template #rotulo="{ rotulo }"><em>{{ rotulo }}</em></template>
        <template #valor="{ valor }"><strong>{{ valor }}</strong></template>
      </Pares>
      <Secao titulo="Variante de painel" :nivel="3" variante="painel" recolhivel>
        <Campo v-model="escolhido" rotulo="Nome" dica="Campo compacto" densidade="compacta" tipo="search" />
      </Secao>
      <Secao titulo="Título grande" tamanho="grande">Conteúdo</Secao>
    </div>
  </Secao>
</template>
