<script setup lang="ts">
import { reactive, ref } from 'vue'
import Divisor from '@/componentes/gestos/Divisor.vue'
import ListaReordenavel from '@/componentes/gestos/ListaReordenavel.vue'
import { gravar, ler } from '@/utilitarios/armazenar'
import { conciliarOrdem } from '@/utilitarios/ordem'

type Nome = 'abas' | 'icones' | 'quadros'
const existentes: Record<Nome, string[]> = {
  abas: ['README.md', 'App.vue', 'a.ts', 'useRedimensionar.ts', 'package.json', 'tokens.css', 'principal.css', 'vite.config.ts', 'main.ts'],
  icones: ['Marcos Code', 'VSCode', 'Currículo', 'Impressão', 'Setup', 'Fotos', 'Configurações'],
  quadros: ['Um', 'Dois', 'Três']
}
const ehLista = (valor: unknown): valor is string[] => Array.isArray(valor) && valor.every((item) => typeof item === 'string')
const abrirOrdem = (nome: Nome) => conciliarOrdem(ler(`prova.${nome}`, ehLista, []), existentes[nome])
const ordens = reactive({ abas: abrirOrdem('abas'), icones: abrirOrdem('icones'), quadros: abrirOrdem('quadros') })
const ativo = ref('')
const cliques = ref(0)
const largura = ref(ler('prova.largura', (valor): valor is number => typeof valor === 'number', 240))
const altura = ref(80)
const mostrarAbas = ref(true)

function guardar(nome: Nome, chaves: string[]) {
  ordens[nome] = chaves
  gravar(`prova.${nome}`, chaves)
}
function ativar(item: string) {
  ativo.value = item
  cliques.value++
}
const proprio = (item: string) => item
const quadro = (item: string) => `<body style="margin:0;font:13px sans-serif;color:gray">quadro ${item}`
Object.assign(window, { prova: { ordens, ativo, cliques, largura, altura, mostrarAbas } })
</script>

<template>
  <main class="flex h-full flex-col gap-4 bg-principal p-4">
    <div class="rounded-medio bg-secundario p-1">
      <ListaReordenavel
        v-if="mostrarAbas" id="abas" :itens="ordens.abas" :chave="proprio" :rotulo="proprio" orientacao="horizontal" nome="Abas" class="rolagem gap-1"
        @reordenar="guardar('abas', $event)"
      >
        <template #item="{ item, arrastando }">
          <div class="flex items-center rounded-pequeno px-2" :class="arrastando ? 'bg-campo text-texto-titulo shadow-flutuante' : ativo === item ? 'bg-ativo' : 'bg-cartao'">
            <button type="button" class="py-2 pr-2" @click="ativar(item)">{{ item }}</button>
            <button type="button" data-sem-arraste :aria-label="`Fechar ${item}`" @click="guardar('abas', ordens.abas.filter((aba) => aba !== item))">x</button>
          </div>
        </template>
      </ListaReordenavel>
    </div>
    <div class="flex min-h-0 flex-1 rounded-medio bg-secundario">
      <div class="rolagem shrink-0 p-2" :style="{ width: `${largura}px` }">
        <ListaReordenavel
          id="quadros" marca="ul" :itens="ordens.quadros" :chave="proprio" :rotulo="proprio" orientacao="vertical" nome="Quadros" class="gap-2"
          @reordenar="guardar('quadros', $event)"
        >
          <template #item="{ item, arrastando }">
            <div class="rounded-medio p-2" :class="arrastando ? 'bg-campo' : 'bg-cartao'">
              <button type="button" @click="ativar(item)">{{ item }}</button>
              <iframe :srcdoc="quadro(item)" :title="item" class="h-10 w-full" />
            </div>
          </template>
        </ListaReordenavel>
      </div>
      <Divisor id="divisor" v-model="largura" :minimo="180" :maximo="600" :padrao="240" eixo="horizontal" rotulo="Largura do painel" @terminar="gravar('prova.largura', $event)" />
      <div class="flex min-w-0 flex-1 flex-col">
        <iframe id="fundo" :srcdoc="quadro('de fundo')" title="Fundo" class="w-full bg-cartao" :style="{ height: `${altura}px` }" />
        <Divisor id="divisor-altura" v-model="altura" :minimo="40" :maximo="200" eixo="vertical" rotulo="Altura do quadro" />
        <ListaReordenavel
          id="icones" :itens="ordens.icones" :chave="proprio" :rotulo="proprio" orientacao="grade" nome="Ícones"
          class="grid grid-cols-[repeat(auto-fill,96px)] gap-2 p-4" @reordenar="guardar('icones', $event)"
        >
          <template #item="{ item, arrastando }">
            <a
              :href="`#${item}`" class="flex h-20 items-center justify-center rounded-medio text-center text-mini"
              :class="arrastando ? 'bg-campo shadow-flutuante' : ativo === item ? 'bg-ativo' : 'bg-cartao'" @click.prevent="ativar(item)"
            >{{ item }}</a>
          </template>
        </ListaReordenavel>
      </div>
    </div>
  </main>
</template>
