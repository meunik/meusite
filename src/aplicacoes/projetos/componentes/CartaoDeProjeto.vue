<script setup lang="ts">
import Botao from '@/componentes/base/Botao.vue'
import Cartao from '@/componentes/base/Cartao.vue'
import Icone from '@/componentes/base/Icone.vue'
import ListaDeTecnologias from '@/componentes/perfil/ListaDeTecnologias.vue'
import IconeDoAplicativo from '@/componentes/sistema/IconeDoAplicativo.vue'
import { useJanelasStore } from '@/stores/janelas'
import type { ProjetoNaTela } from '../lista'

defineProps<{ projeto: ProjetoNaTela }>()
const janelas = useJanelasStore()
</script>

<template>
  <Cartao marca="li">
    <div class="flex gap-4">
      <IconeDoAplicativo v-if="projeto.aplicacao" :app="projeto.aplicacao.app" :tamanho="52" />
      <span v-else class="grid size-13 shrink-0 place-items-center rounded-medio bg-campo">
        <Icone :nome="projeto.icone ?? 'lucide:folder-code'" :tamanho="30" />
      </span>
      <div class="flex min-w-0 flex-1 flex-col gap-3">
        <div>
          <h3 class="text-medio">{{ projeto.nome }}</h3>
          <p class="text-pequeno">{{ projeto.descricao }}</p>
        </div>
        <ListaDeTecnologias :icones="projeto.tecnologias" />
        <div class="flex flex-wrap gap-2">
          <Botao
            v-if="projeto.aplicacao"
            variante="primario"
            icone="lucide:app-window"
            :rotulo="`Abrir a página de ${projeto.nome}`"
            @click="janelas.abrir(projeto.aplicacao.app.id)"
          >
            Abrir página
          </Botao>
          <Botao v-else icone="lucide:external-link" :href="projeto.url" :rotulo="`Abrir ${projeto.nome} em outra aba`">Abrir em outra aba</Botao>
          <Botao v-if="projeto.publicacao" icone="lucide:store" :href="projeto.publicacao.url" :rotulo="`${projeto.nome} na ${projeto.publicacao.onde}, em outra aba`">
            {{ projeto.publicacao.onde }}
          </Botao>
        </div>
      </div>
    </div>
  </Cartao>
</template>
