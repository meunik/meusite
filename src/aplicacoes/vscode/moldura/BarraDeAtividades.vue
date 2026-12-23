<script setup lang="ts">
import { useJanelasStore } from '@/stores/janelas'
import { ABA_DE_FOTOS } from '../editor/abas'
import { useEditorStore } from '../stores/editor'
import { ATIVIDADES, ID_DO_PAINEL } from './atividades'
import BotaoDeAtividade from './BotaoDeAtividade.vue'

const editor = useEditorStore()
const janelas = useJanelasStore()
</script>

<template>
  <nav aria-label="Barra de atividades" class="rolagem flex w-12 shrink-0 flex-col border-r border-borda-secundaria bg-navbar [scrollbar-width:none]">
    <BotaoDeAtividade
      v-for="{ id, nome, icone } in ATIVIDADES"
      :key="id"
      :nome="nome"
      :icone="icone"
      :ativo="editor.painel === id"
      :aria-expanded="editor.painel === id"
      :aria-controls="ID_DO_PAINEL"
      :data-atividade="id"
      @click="editor.alternarPainel(id)"
    />
    <BotaoDeAtividade :nome="ABA_DE_FOTOS.titulo" :icone="ABA_DE_FOTOS.icone" @click="editor.abrir(ABA_DE_FOTOS)" />
    <BotaoDeAtividade nome="Configurações" icone="lucide:settings" class="mt-auto" @click="janelas.abrir('configuracoes')" />
  </nav>
</template>
