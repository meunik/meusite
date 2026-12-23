<script setup lang="ts">
import ItemDeLista from '@/componentes/base/ItemDeLista.vue'
import { iconeDoArquivo } from '@/icones/arquivos'
import { paiDe } from '../../arquivos/arvore'
import type { ArquivoAchado } from '../../arquivos/pesquisar'
import { useArquivosStore } from '../../stores/arquivos'
import { useEditorStore } from '../../stores/editor'

/** Um arquivo do resultado, com as linhas em que o termo aparece. */
defineProps<{ achado: ArquivoAchado }>()

const arquivos = useArquivosStore()
const editor = useEditorStore()
</script>

<template>
  <div>
    <ItemDeLista
      :titulo="achado.item.nome"
      :detalhe="paiDe(achado.item.caminho)"
      :icone="iconeDoArquivo(achado.item.nome)"
      :ativo="editor.ativa === achado.item.caminho"
      :title="achado.item.caminho"
      densidade="compacta"
      @click="arquivos.abrirArquivo(achado.item.caminho)"
    />
    <ItemDeLista
      v-for="trecho in achado.trechos"
      :key="trecho.linha"
      titulo=""
      :recuo="2"
      densidade="compacta"
      :title="`Linha ${trecho.linha}`"
      @click="arquivos.abrirArquivo(achado.item.caminho)"
    >
      <span class="text-mini">{{ trecho.antes }}<strong class="rounded-pequeno bg-selecao text-texto-titulo">{{ trecho.achado }}</strong>{{ trecho.depois }}</span>
    </ItemDeLista>
    <p v-if="achado.outros" class="pb-1 pl-8 text-mini text-texto-secundario">
      e mais {{ achado.outros }} {{ achado.outros === 1 ? 'linha' : 'linhas' }}
    </p>
  </div>
</template>
