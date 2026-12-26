<script setup lang="ts">
import { computed } from 'vue'
import Icone from '@/componentes/base/Icone.vue'
import { useArquivosStore } from '../stores/arquivos'
import { useEditorStore } from '../stores/editor'
import { useSalvosStore } from '../stores/salvos'
import { useSincroniaStore } from '../stores/sincronia'
import { contagem } from './contagem'

/** Quem está com o arquivo aberto, se ele já está salvo e quanto falta para ele sair do ar. */
const HORA = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

const editor = useEditorStore()
const arquivos = useArquivosStore()
const salvos = useSalvosStore()
const sincronia = useSincroniaStore()

const item = computed(() => (editor.ativa === null ? null : arquivos.achar(editor.ativa)))
const salvo = computed(() => (item.value?.origem === 'salvo' ? salvos.achar(item.value.nome) : null))
const pessoas = computed(() => (salvo.value ? sincronia.pessoas(salvo.value.nome) : 0))
const quem = computed(() => (pessoas.value === 1 ? 'Só você está com este arquivo aberto agora' : `${pessoas.value} pessoas estão com este arquivo aberto agora, contando você`))
const situacao = computed(() => {
  if (!salvo.value) return ''
  if (sincronia.falha(salvo.value.nome)) return 'Não salvo'
  return arquivos.pendente(item.value!.caminho) ? 'Salvando…' : 'Salvo'
})
</script>

<template>
  <span v-if="pessoas" data-pessoas class="flex items-center gap-1 tabular-nums" :title="quem">
    <Icone nome="lucide:eye" :tamanho="14" /><span aria-hidden="true">{{ pessoas }}</span><span class="so-leitores">{{ quem }}</span>
  </span>
  <span v-if="salvo" :title="sincronia.falha(salvo.nome) ?? 'O que você escreve é salvo sozinho e aparece na hora para quem está com o arquivo aberto'">{{ situacao }}</span>
  <span v-if="salvo" role="timer" class="flex items-center gap-1.5 tabular-nums" :title="`Sai do ar em ${HORA.format(salvo.expiraEm)}. Se alguém estiver com ele aberto nessa hora, ganha mais 24 horas`">
    <Icone nome="lucide:timer" :tamanho="14" />
    Expira em {{ contagem(salvo.expiraEm - salvos.agora) }}
  </span>
  <span v-else-if="item?.origem === 'rascunho'">Não salvo (Ctrl+S)</span>
</template>
