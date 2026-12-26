<script setup lang="ts">
import { computed, ref } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import { useMenuStore } from '../stores/menu'
import { useSincroniaStore } from '../stores/sincronia'
import type { ItemDaArvore } from '../tipos'
import Dialogo from './Dialogo.vue'

const { item } = defineProps<{ item: ItemDaArvore }>()

const menu = useMenuStore()
const sincronia = useSincroniaStore()
const { caminho, tipo, nome, origem } = item
const excluindo = ref(false)
const recusa = ref<string | null>(null)

const quantos = computed(() => menu.salvosDe(item).length)
const outros = computed(() => (origem === 'salvo' ? Math.max(0, sincronia.pessoas(nome) - 1) : 0))
const aviso = computed(() => {
  if (origem === 'rascunho') return 'Ele ainda não foi salvo, e o texto se perde.'
  if (tipo === 'arquivo') return 'O arquivo sai do ar para todos, e não dá para desfazer.'
  if (!quantos.value) return 'A pasta está vazia.'
  return `${quantos.value === 1 ? 'O arquivo que está nela sai' : `Os ${quantos.value} arquivos que estão nela saem`} do ar para todos, e não dá para desfazer.`
})

async function confirmar() {
  excluindo.value = true
  recusa.value = await menu.excluir(caminho)
  excluindo.value = false
  if (!recusa.value) menu.dialogo = null
}
</script>

<template>
  <Dialogo :titulo="tipo === 'pasta' ? `Excluir a pasta ${nome}?` : `Excluir ${nome}?`">
    <p class="text-pequeno">{{ aviso }}</p>
    <p v-if="outros" class="text-pequeno">{{ outros === 1 ? 'Outra pessoa está' : `Outras ${outros} pessoas estão` }} com ele aberto agora.</p>
    <p v-if="recusa" role="alert" class="text-mini text-erro">{{ recusa }}</p>
    <template #botoes>
      <Botao data-foco @click="menu.dialogo = null">Cancelar</Botao>
      <Botao variante="primario" :desativado="excluindo" @click="confirmar">{{ excluindo ? 'Excluindo…' : 'Excluir' }}</Botao>
    </template>
  </Dialogo>
</template>
