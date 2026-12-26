<script setup lang="ts">
import { computed } from 'vue'
import MenuDeContexto from '@/componentes/base/MenuDeContexto.vue'
import { acharApp } from '@/sistema/registro'
import { recusaDaPasta } from '@/utilitarios/arquivoSalvo'
import { useArquivosStore } from '../stores/arquivos'
import { useMenuStore, type MenuAberto } from '../stores/menu'
import { opcoesDoMenu } from './opcoes'

/** Botão direito num arquivo ou numa pasta: da árvore, da faixa de abas ou dos editores abertos. */
const { pedido } = defineProps<{ pedido: MenuAberto }>()

const arquivos = useArquivosStore()
const menu = useMenuStore()
const item = computed(() => arquivos.achar(pedido.caminho))
const opcoes = computed(() => (item.value ? opcoesDoMenu(item.value, {
  renomeavel: arquivos.mexivel(item.value, 'renomear'), excluivel: arquivos.mexivel(item.value, 'excluir'),
  recebe: recusaDaPasta(item.value.caminho) === null, temChat: acharApp('marcos-code') !== null
}) : []))
</script>

<template>
  <MenuDeContexto
    v-if="item"
    :nome="`Opções de ${item.nome}`"
    :opcoes="opcoes"
    :ancora="pedido.ancora"
    :ponto="pedido.ponto"
    lado="direita"
    densidade="compacta"
    @escolher="(acao) => menu.fazer(acao, pedido.caminho)"
    @fechar="menu.aberto = null"
  />
</template>
