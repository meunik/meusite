<script setup lang="ts">
import Botao from '@/componentes/base/Botao.vue'
import Cartao from '@/componentes/base/Cartao.vue'
import Icone from '@/componentes/base/Icone.vue'
import Secao from '@/componentes/base/Secao.vue'
import { useJanelasStore } from '@/stores/janelas'
import { itensDa } from '../secoes'
import { contagem, emProjetos, empresas } from '../trabalhos'
import CartaoDoCurriculo from './CartaoDoCurriculo.vue'

/** O total, os projetos dele e os principais de cada empresa. O resto fica na tela de Projetos. */
const janelas = useJanelasStore()
</script>

<template>
  <div class="flex flex-col gap-5">
    <Cartao class="gap-3!">
      <p class="flex items-center gap-3">
        <strong class="text-enorme leading-none font-bold text-destaque-claro tabular-nums claro:text-destaque-escuro">{{ contagem.total }}</strong>
        <span class="text-pequeno">
          <span class="block font-semibold text-texto-titulo">projetos no total</span>
          {{ contagem.deTrabalho }} de trabalho e {{ contagem.pessoais }} pessoais
        </span>
      </p>
      <Botao tamanho="pequeno" icone="lucide:folder-code" class="self-start max-md:min-h-11" @click="janelas.abrir('projetos')">Ver todos</Botao>
    </Cartao>

    <Secao titulo="Pessoais" :quantidade="contagem.pessoais" :nivel="3">
      <ol class="flex flex-col gap-3">
        <CartaoDoCurriculo v-for="item in itensDa('projetos')" :key="item.titulo" :item="item" />
      </ol>
    </Secao>

    <Secao v-if="empresas.length" titulo="De trabalho" :quantidade="contagem.deTrabalho" :nivel="3">
      <div class="flex flex-col gap-3">
        <Cartao v-for="{ empresa, quantos, principais, restantes } in empresas" :key="empresa">
          <h4 class="text-corpo text-balance">{{ empresa }} <span class="font-normal text-texto-secundario">({{ quantos }})</span></h4>
          <ul class="flex flex-col gap-2.5" :aria-label="`Principais projetos: ${empresa}`">
            <li v-for="projeto in principais" :key="projeto.nome" class="flex items-start gap-2.5">
              <Icone :nome="projeto.icone" :tamanho="18" class="mt-0.5 text-icone-ativo" />
              <span class="min-w-0">
                <span class="block text-texto-titulo">{{ projeto.nome }}</span>
                <span class="block text-mini text-texto-secundario">{{ projeto.papel }}, {{ projeto.periodo }}</span>
              </span>
            </li>
          </ul>
          <Botao tamanho="pequeno" icone="lucide:folder-code" class="self-start max-md:min-h-11" @click="janelas.abrir('projetos', { empresa })">
            {{ restantes ? `Mais ${emProjetos(restantes)}` : 'Ver em Projetos' }}
          </Botao>
        </Cartao>
      </div>
    </Secao>
  </div>
</template>
