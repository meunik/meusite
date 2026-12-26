<script setup lang="ts">
import MenuDeContexto, { type OpcaoDoMenu } from '@/componentes/base/MenuDeContexto.vue'
import { useArquivosStore } from '../../stores/arquivos'
import { useSalvamentoStore } from '../../stores/salvamento'

/** Botão direito na área livre do DIRETÓRIO: vale para a árvore toda, e não para um item. */
defineProps<{ ancora: HTMLElement; ponto: { x: number; y: number } }>()
const emit = defineEmits<{ novaPasta: []; fechar: [] }>()

type Acao = 'novo-arquivo' | 'nova-pasta' | 'recolher' | 'expandir'

const arquivos = useArquivosStore()
const salvamento = useSalvamentoStore()

const OPCOES: OpcaoDoMenu<Acao>[] = [
  { id: 'novo-arquivo', titulo: 'Novo Arquivo' },
  { id: 'nova-pasta', titulo: 'Nova Pasta' },
  { id: 'recolher', titulo: 'Recolher Tudo', separa: true },
  { id: 'expandir', titulo: 'Expandir Tudo' }
]
const ACOES: Record<Acao, () => void> = {
  'novo-arquivo': () => salvamento.criarRascunho(),
  'nova-pasta': () => emit('novaPasta'),
  recolher: () => arquivos.recolherTodas(),
  expandir: () => arquivos.expandirTodas()
}
</script>

<template>
  <MenuDeContexto
    nome="Opções do diretório"
    :opcoes="OPCOES"
    :ancora="ancora"
    :ponto="ponto"
    lado="direita"
    densidade="compacta"
    @escolher="(acao) => ACOES[acao]()"
    @fechar="emit('fechar')"
  />
</template>
