<script setup lang="ts">
import { computed } from 'vue'
import FotoDoMarcos from '@/componentes/perfil/FotoDoMarcos.vue'
import ListaDeRedes from '@/componentes/perfil/ListaDeRedes.vue'
import ListaDeTecnologias from '@/componentes/perfil/ListaDeTecnologias.vue'
import { DADOS } from '@/dados'
import { useArquivosStore } from '../stores/arquivos'
import { useEditorStore } from '../stores/editor'
import FrasesParaOChat from './FrasesParaOChat.vue'
import ListaDeArquivos from './ListaDeArquivos.vue'

const editor = useEditorStore()
const arquivos = useArquivosStore()

const { informacoesPessoais: pessoa, habilidades } = DADOS.curriculo
const stacks = habilidades.flatMap(({ itens }) => itens).flatMap(({ icone }) => icone ?? [])

const acharTodos = (caminhos: string[]) =>
  caminhos.flatMap((caminho) => arquivos.achar(caminho) ?? []).filter(({ tipo }) => tipo === 'arquivo')
const iniciar = computed(() => acharTodos(['Profissional/Curriculo.md', 'README.md', 'Setup.json']))
const recentes = computed(() => acharTodos(editor.recentes))
</script>

<template>
  <div class="@container rolagem min-h-0 flex-1">
    <div class="mx-auto flex max-w-240 flex-col gap-8 p-6 text-corpo @2xl:px-10 @2xl:py-12">
      <header>
        <h3 class="text-enorme">Olá, sou {{ pessoa.nome }}</h3>
        <p class="text-texto-secundario">Bem-vindo ao meu site</p>
      </header>
      <div class="grid gap-8 @2xl:grid-cols-2">
        <div class="flex min-w-0 flex-col gap-6">
          <ListaDeArquivos titulo="Iniciar" :itens="iniciar" />
          <ListaDeArquivos titulo="Recentes" :itens="recentes" vazio="Nenhum arquivo recente" />
        </div>
        <section class="flex min-w-0 flex-col gap-4">
          <h4 class="text-grande text-texto-secundario">Resumo</h4>
          <div class="flex items-center gap-4">
            <FotoDoMarcos :tamanho="80" />
            <div class="min-w-0">
              <p class="text-medio font-semibold text-texto-titulo">{{ pessoa.nome }} {{ pessoa.sobreNome }}</p>
              <p class="text-texto-destaque">{{ pessoa.cargo }}</p>
            </div>
          </div>
          <ListaDeRedes />
          <ListaDeTecnologias :icones="stacks" so-icones :tamanho="24" />
        </section>
      </div>
      <FrasesParaOChat />
    </div>
  </div>
</template>
