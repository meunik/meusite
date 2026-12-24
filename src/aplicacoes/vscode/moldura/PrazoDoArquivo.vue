<script setup lang="ts">
import { computed } from 'vue'
import Icone from '@/componentes/base/Icone.vue'
import { useArquivosStore } from '../stores/arquivos'
import { useEditorStore } from '../stores/editor'
import { useSalvosStore } from '../stores/salvos'
import { contagem } from './contagem'

/** Quanto falta para o arquivo aberto sair do ar. Rascunho mostra que ainda não foi salvo. */
const HORA = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

const editor = useEditorStore()
const arquivos = useArquivosStore()
const salvos = useSalvosStore()

const item = computed(() => (editor.ativa === null ? null : arquivos.achar(editor.ativa)))
const salvo = computed(() => (item.value?.origem === 'salvo' ? salvos.achar(item.value.nome) : null))
</script>

<template>
  <span v-if="salvo" role="timer" class="flex items-center gap-1.5 tabular-nums" :title="`Sai do ar em ${HORA.format(salvo.expiraEm)}`">
    <Icone nome="lucide:timer" :tamanho="14" />
    Expira em {{ contagem(salvo.expiraEm - salvos.agora) }}
  </span>
  <span v-else-if="item?.origem === 'rascunho'">Não salvo (Ctrl+S)</span>
</template>
